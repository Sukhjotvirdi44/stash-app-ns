export const CATEGORIES = [
  "Food",
  "Clothing",
  "Tech",
  "Entertainment",
  "Transit",
  "Services",
] as const;
export type Category = (typeof CATEGORIES)[number];

export interface Card {
  id: string;
  name: string;
  description: string;
}

export interface Discount {
  id: string;
  business_name: string;
  category: Category;
  discount_text: string;
  card_id: string;
  card_name: string;
  conditions: string;
  address: string;
  lat: number;
  lng: number;
  last_checked: string;
  active: boolean;
  sample_data: boolean;
  created_at: string;
}

export interface DiscountCollection {
  discounts: Discount[];
  ownedCardIds: string[];
  favouriteIds: string[];
}

export interface Profile {
  userId: string;
  displayName: string;
  email: string;
  isAdmin: boolean;
  cardCount: number;
  favouriteCount: number;
}

export interface AdminReport {
  id: string;
  discount_id: string;
  business_name: string;
  reason: string;
  status: "open" | "resolved";
  created_at: string;
}

export interface AdminData {
  discounts: Discount[];
  cards: Card[];
  reports: AdminReport[];
}

export type DiscountInput = Omit<Discount, "id" | "card_name" | "created_at">;
