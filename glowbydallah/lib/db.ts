import { createClient } from "@supabase/supabase-js";
import type { Row, Settings, Shop } from "./products.ts";

export const SHOP_TAG = "shop";
export const dbUrl = () => process.env.NEXT_PUBLIC_SUPABASE_URL!;
export const publicKey = () => process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

export const connect = (key: string, init: RequestInit = { cache: "no-store" }, token?: string) =>
  createClient(dbUrl(), key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      ...(token ? { headers: { Authorization: `Bearer ${token}` } } : {}),
      fetch: (url, i) => fetch(url, { signal: AbortSignal.timeout(10_000), ...i, ...init }),
    },
  });

/** Products and delivery prices. Kept for a minute, and refreshed at once when the admin page saves. */
export async function loadShop(): Promise<Shop> {
  const db = connect(publicKey(), { next: { revalidate: 60, tags: [SHOP_TAG] } } as RequestInit);
  const [products, settings] = await Promise.all([
    db.from("products").select("*").eq("active", true).order("sort").order("id"),
    db.from("settings").select("delivery_fee, free_delivery_from, listed").single(),
  ]);
  // Throwing keeps the last good page online instead of showing an empty shop.
  if (products.error || settings.error) throw new Error(`Could not load the shop: ${(products.error ?? settings.error)!.message}`);
  return { products: products.data as Row[], settings: settings.data as Settings };
}
