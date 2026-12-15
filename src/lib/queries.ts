import { queryOptions } from "@tanstack/react-query";
import { getAdminData, getCards, getDiscount, getDiscounts, getProfile } from "./stash.functions";

export const profileQuery = () =>
  queryOptions({ queryKey: ["profile"], queryFn: () => getProfile() });
export const cardsQuery = () => queryOptions({ queryKey: ["cards"], queryFn: () => getCards() });
export const discountsQuery = () =>
  queryOptions({ queryKey: ["discounts"], queryFn: () => getDiscounts() });
export const discountQuery = (id: string) =>
  queryOptions({ queryKey: ["discount", id], queryFn: () => getDiscount({ data: { id } }) });
export const adminQuery = () =>
  queryOptions({ queryKey: ["admin"], queryFn: () => getAdminData() });
