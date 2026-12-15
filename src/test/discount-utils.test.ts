import { describe, expect, it } from "vitest";
import { distanceKm, filterDiscounts, formatDistance, isNewThisWeek } from "@/lib/discount-utils";
import type { Discount } from "@/lib/stash.types";

const now = new Date("2026-12-11T16:00:00Z");
function offer(overrides: Partial<Discount> = {}): Discount {
  return {
    id: "a",
    business_name: "The Wooden Monkey",
    category: "Food",
    discount_text: "15% off",
    card_id: "spc",
    card_name: "SPC",
    conditions: "Dine in",
    address: "Halifax, NS",
    lat: 44.6448,
    lng: -63.5736,
    last_checked: "2026-12-10",
    active: true,
    sample_data: true,
    created_at: "2026-12-01T10:00:00Z",
    ...overrides,
  };
}

describe("personalized discounts", () => {
  it("shows only discounts whose required card the student owns", () => {
    const result = filterDiscounts([offer(), offer({ id: "b", card_id: "isic" })], {
      ownedCardIds: ["spc"],
      now,
    });
    expect(result.map((item) => item.id)).toEqual(["a"]);
  });

  it("searches by business name without matching unrelated businesses", () => {
    const result = filterDiscounts([offer(), offer({ id: "b", business_name: "Café Lara" })], {
      ownedCardIds: ["spc"],
      query: "lara",
      now,
    });
    expect(result.map((item) => item.business_name)).toEqual(["Café Lara"]);
  });

  it("filters to exactly the selected category", () => {
    const result = filterDiscounts([offer(), offer({ id: "b", category: "Tech" })], {
      ownedCardIds: ["spc"],
      category: "Tech",
      now,
    });
    expect(result.map((item) => item.id)).toEqual(["b"]);
  });

  it("sorts nearest discounts first when near me is active", () => {
    const near = offer({ id: "near", lat: 44.6488, lng: -63.5752 });
    const far = offer({ id: "far", lat: 44.7286, lng: -63.6574 });
    const result = filterDiscounts([far, near], {
      ownedCardIds: ["spc"],
      sort: "distance",
      origin: { lat: 44.6488, lng: -63.5752 },
      now,
    });
    expect(result.map((item) => item.id)).toEqual(["near", "far"]);
  });

  it("keeps favourites restricted to the student's own saved discounts", () => {
    const result = filterDiscounts([offer(), offer({ id: "b" })], {
      ownedCardIds: ["spc"],
      favouritesOnly: true,
      favouriteIds: ["b"],
      now,
    });
    expect(result.map((item) => item.id)).toEqual(["b"]);
  });

  it("treats only discounts created within the last seven days as new this week", () => {
    expect(isNewThisWeek(offer({ created_at: "2026-12-08T10:00:00Z" }), now)).toBe(true);
    expect(isNewThisWeek(offer({ created_at: "2026-12-01T10:00:00Z" }), now)).toBe(false);
  });

  it("calculates zero distance at the same coordinates and formats sub-kilometre distances", () => {
    expect(distanceKm({ lat: 44.64, lng: -63.57 }, { lat: 44.64, lng: -63.57 })).toBe(0);
    expect(formatDistance(0.42)).toBe("400 m");
  });
});
