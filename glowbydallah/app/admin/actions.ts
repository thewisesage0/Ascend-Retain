"use server";
import { updateTag } from "next/cache";
import { connect, publicKey, SHOP_TAG } from "@/lib/db";

/** Shows saved changes on the shop straight away. Only works for a signed-in admin. */
export async function refreshShop(token: string) {
  const { data } = await connect(publicKey(), undefined, String(token)).rpc("am_i_admin");
  if (data === true) updateTag(SHOP_TAG);
}
