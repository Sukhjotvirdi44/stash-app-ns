import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import {
  CATEGORIES,
  type AdminData,
  type AdminReport,
  type Card,
  type Discount,
  type DiscountCollection,
  type Profile,
} from "./stash.types";

const idSchema = z.string().uuid();
const discountSchema = z.object({
  business_name: z.string().trim().min(2).max(120),
  category: z.enum(CATEGORIES),
  discount_text: z.string().trim().min(3).max(180),
  card_id: idSchema,
  conditions: z.string().trim().min(3).max(1000),
  address: z.string().trim().min(3).max(240),
  lat: z.number().min(43).max(47),
  lng: z.number().min(-67).max(-59),
  last_checked: z.string().date(),
  active: z.boolean(),
  sample_data: z.boolean(),
});

type Client = SupabaseClient<Database>;
type DiscountRow = Database["public"]["Tables"]["discounts"]["Row"] & {
  cards: { name: string } | null;
};

function mapDiscount(row: DiscountRow): Discount {
  return {
    id: row.id,
    business_name: row.business_name,
    category: row.category as Discount["category"],
    discount_text: row.discount_text,
    card_id: row.card_id,
    card_name: row.cards?.name ?? "Student card",
    conditions: row.conditions,
    address: row.address,
    lat: row.lat,
    lng: row.lng,
    last_checked: row.last_checked,
    active: row.active,
    sample_data: row.sample_data,
    created_at: row.created_at,
  };
}

async function requireAdmin(supabase: Client, userId: string) {
  const { data, error } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
  if (error || !data) throw new Error("Admin access is required for this action.");
}

export const getProfile = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<Profile> => {
    const [profileResult, roleResult, userResult, cardsResult, favouritesResult] =
      await Promise.all([
        context.supabase
          .from("profiles")
          .select("display_name")
          .eq("user_id", context.userId)
          .maybeSingle(),
        context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" }),
        context.supabase.auth.getUser(),
        context.supabase.from("user_cards").select("card_id", { count: "exact", head: true }),
        context.supabase.from("favourites").select("discount_id", { count: "exact", head: true }),
      ]);
    if (profileResult.error) throw new Error("Your profile could not be loaded.");
    return {
      userId: context.userId,
      displayName: profileResult.data?.display_name ?? "",
      email: userResult.data.user?.email ?? "",
      isAdmin: Boolean(roleResult.data),
      cardCount: cardsResult.count ?? 0,
      favouriteCount: favouritesResult.count ?? 0,
    };
  });

export const updateProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ displayName: z.string().trim().min(2).max(60) }))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("profiles")
      .update({ display_name: data.displayName, updated_at: new Date().toISOString() })
      .eq("user_id", context.userId);
    if (error) throw new Error("Your display name could not be saved.");
    return { ok: true };
  });

export const getCards = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const [cardsResult, ownedResult] = await Promise.all([
      context.supabase.from("cards").select("id, name, description").order("name"),
      context.supabase.from("user_cards").select("card_id"),
    ]);
    if (cardsResult.error || ownedResult.error)
      throw new Error("Your student cards could not be loaded.");
    return {
      cards: cardsResult.data as Card[],
      ownedCardIds: ownedResult.data.map((row) => row.card_id),
    };
  });

export const setUserCards = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ cardIds: z.array(idSchema).max(20) }))
  .handler(async ({ data, context }) => {
    const cardIds = [...new Set(data.cardIds)];
    const { error: deleteError } = await context.supabase
      .from("user_cards")
      .delete()
      .eq("user_id", context.userId);
    if (deleteError) throw new Error("Your cards could not be updated.");
    if (cardIds.length) {
      const { error } = await context.supabase
        .from("user_cards")
        .insert(cardIds.map((card_id) => ({ user_id: context.userId, card_id })));
      if (error)
        throw new Error("Your cards could not be updated. Check your selections and try again.");
    }
    return { ok: true, count: cardIds.length };
  });

export const getDiscounts = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<DiscountCollection> => {
    const [discountResult, ownedResult, favouriteResult] = await Promise.all([
      context.supabase
        .from("discounts")
        .select(
          "id, business_name, category, discount_text, card_id, conditions, address, lat, lng, last_checked, active, sample_data, created_at, cards!inner(name)",
        )
        .eq("active", true)
        .order("business_name")
        .limit(200),
      context.supabase.from("user_cards").select("card_id"),
      context.supabase.from("favourites").select("discount_id"),
    ]);
    if (discountResult.error || ownedResult.error || favouriteResult.error) {
      throw new Error("Discounts could not be loaded. Please try again.");
    }
    return {
      discounts: (discountResult.data as unknown as DiscountRow[]).map(mapDiscount),
      ownedCardIds: ownedResult.data.map((row) => row.card_id),
      favouriteIds: favouriteResult.data.map((row) => row.discount_id),
    };
  });

export const getDiscount = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: idSchema }))
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase
      .from("discounts")
      .select(
        "id, business_name, category, discount_text, card_id, conditions, address, lat, lng, last_checked, active, sample_data, created_at, cards!inner(name)",
      )
      .eq("id", data.id)
      .maybeSingle();
    if (error) throw new Error("This discount could not be loaded.");
    if (!row) return null;
    const [favourite, owned] = await Promise.all([
      context.supabase
        .from("favourites")
        .select("discount_id")
        .eq("discount_id", data.id)
        .maybeSingle(),
      context.supabase
        .from("user_cards")
        .select("card_id")
        .eq("card_id", row.card_id)
        .maybeSingle(),
    ]);
    return {
      discount: mapDiscount(row as unknown as DiscountRow),
      isFavourite: Boolean(favourite.data),
      ownsCard: Boolean(owned.data),
    };
  });

export const toggleFavourite = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ discountId: idSchema, favourite: z.boolean() }))
  .handler(async ({ data, context }) => {
    const result = data.favourite
      ? await context.supabase
          .from("favourites")
          .insert({ user_id: context.userId, discount_id: data.discountId })
      : await context.supabase.from("favourites").delete().eq("discount_id", data.discountId);
    if (result.error) throw new Error("Your favourites could not be updated.");
    return { ok: true };
  });

export const reportDiscount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ discountId: idSchema, reason: z.string().trim().min(10).max(1000) }))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("reports").insert({
      user_id: context.userId,
      discount_id: data.discountId,
      reason: data.reason,
    });
    if (error) throw new Error("Your report could not be sent. Please try again.");
    return { ok: true };
  });

export const getAdminData = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<AdminData> => {
    await requireAdmin(context.supabase, context.userId);
    const [discountResult, cardResult, reportResult] = await Promise.all([
      context.supabase
        .from("discounts")
        .select(
          "id, business_name, category, discount_text, card_id, conditions, address, lat, lng, last_checked, active, sample_data, created_at, cards!inner(name)",
        )
        .order("business_name")
        .limit(500),
      context.supabase.from("cards").select("id, name, description").order("name"),
      context.supabase
        .from("reports")
        .select("id, discount_id, reason, status, created_at, discounts!inner(business_name)")
        .order("created_at", { ascending: false })
        .limit(200),
    ]);
    if (discountResult.error || cardResult.error || reportResult.error)
      throw new Error("Admin data could not be loaded.");
    const reports: AdminReport[] = reportResult.data.map((row) => ({
      id: row.id,
      discount_id: row.discount_id,
      business_name: row.discounts.business_name,
      reason: row.reason,
      status: row.status as "open" | "resolved",
      created_at: row.created_at,
    }));
    return {
      discounts: (discountResult.data as unknown as DiscountRow[]).map(mapDiscount),
      cards: cardResult.data,
      reports,
    };
  });

export const createDiscount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(discountSchema)
  .handler(async ({ data, context }) => {
    await requireAdmin(context.supabase, context.userId);
    const { error } = await context.supabase.from("discounts").insert(data);
    if (error) throw new Error("The discount could not be added. Check the details and try again.");
    return { ok: true };
  });

export const updateDiscount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: idSchema, discount: discountSchema }))
  .handler(async ({ data, context }) => {
    await requireAdmin(context.supabase, context.userId);
    const { error } = await context.supabase
      .from("discounts")
      .update(data.discount)
      .eq("id", data.id);
    if (error) throw new Error("The discount could not be saved.");
    return { ok: true };
  });

export const deleteDiscount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: idSchema }))
  .handler(async ({ data, context }) => {
    await requireAdmin(context.supabase, context.userId);
    const { error } = await context.supabase.from("discounts").delete().eq("id", data.id);
    if (error)
      throw new Error(
        "The discount could not be removed. Resolve its reports first or deactivate it instead.",
      );
    return { ok: true };
  });

export const resolveReport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: idSchema }))
  .handler(async ({ data, context }) => {
    await requireAdmin(context.supabase, context.userId);
    const { error } = await context.supabase
      .from("reports")
      .update({ status: "resolved" })
      .eq("id", data.id);
    if (error) throw new Error("The report could not be resolved.");
    return { ok: true };
  });

export const deactivateDiscount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: idSchema }))
  .handler(async ({ data, context }) => {
    await requireAdmin(context.supabase, context.userId);
    const { error } = await context.supabase
      .from("discounts")
      .update({ active: false })
      .eq("id", data.id);
    if (error) throw new Error("The discount could not be deactivated.");
    return { ok: true };
  });
