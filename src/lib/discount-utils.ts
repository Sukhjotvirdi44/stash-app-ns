import type { Discount } from "./stash.types";

export interface Coordinates {
  lat: number;
  lng: number;
}

export const AREAS: Record<string, Coordinates> = {
  "Downtown Halifax": { lat: 44.6488, lng: -63.5752 },
  "North End Halifax": { lat: 44.6562, lng: -63.5941 },
  "Downtown Dartmouth": { lat: 44.6652, lng: -63.5682 },
  "Dartmouth Crossing": { lat: 44.7024, lng: -63.6125 },
  Bedford: { lat: 44.7286, lng: -63.6574 },
};

export function distanceKm(from: Coordinates, to: Coordinates) {
  const earthRadiusKm = 6371;
  const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
  const dLat = toRadians(to.lat - from.lat);
  const dLng = toRadians(to.lng - from.lng);
  const lat1 = toRadians(from.lat);
  const lat2 = toRadians(to.lat);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return earthRadiusKm * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function formatDistance(km: number) {
  if (km < 1) return `${Math.max(50, Math.round((km * 1000) / 50) * 50)} m`;
  return `${km.toFixed(km < 10 ? 1 : 0)} km`;
}

export function isNewThisWeek(discount: Discount, now = new Date()) {
  const created = new Date(discount.created_at).getTime();
  const sevenDaysAgo = now.getTime() - 7 * 24 * 60 * 60 * 1000;
  return created >= sevenDaysAgo && created <= now.getTime() + 24 * 60 * 60 * 1000;
}

export interface DiscountFilters {
  query?: string | undefined;
  category?: string | undefined;
  ownedCardIds: string[];
  favouritesOnly?: boolean | undefined;
  favouriteIds?: string[] | undefined;
  newOnly?: boolean | undefined;
  sort?: "recommended" | "distance" | undefined;
  origin?: Coordinates | undefined;
  now?: Date | undefined;
}

export function filterDiscounts(discounts: Discount[], filters: DiscountFilters) {
  const query = filters.query?.trim().toLocaleLowerCase() ?? "";
  const owned = new Set(filters.ownedCardIds);
  const favourites = new Set(filters.favouriteIds ?? []);

  const result = discounts.filter((discount) => {
    if (!owned.has(discount.card_id)) return false;
    if (filters.favouritesOnly && !favourites.has(discount.id)) return false;
    if (filters.category && filters.category !== "All" && discount.category !== filters.category)
      return false;
    if (filters.newOnly && !isNewThisWeek(discount, filters.now)) return false;
    return !query || discount.business_name.toLocaleLowerCase().includes(query);
  });

  if (filters.sort === "distance" && filters.origin) {
    const origin = filters.origin;
    return result.sort(
      (a, b) =>
        distanceKm(origin, { lat: a.lat, lng: a.lng }) -
        distanceKm(origin, { lat: b.lat, lng: b.lng }),
    );
  }

  return result.sort((a, b) => {
    const newDifference =
      Number(isNewThisWeek(b, filters.now)) - Number(isNewThisWeek(a, filters.now));
    return newDifference || a.business_name.localeCompare(b.business_name);
  });
}

export function formatCheckedDate(value: string) {
  return new Intl.DateTimeFormat("en-CA", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}T12:00:00Z`));
}
