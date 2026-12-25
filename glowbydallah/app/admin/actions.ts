"use server";
import { updateTag } from "next/cache";
import { alertEmail, canEmail, sendEmail } from "@/lib/alert";
import { connect, publicKey, SHOP_TAG } from "@/lib/db";

/** Shows saved changes on the shop straight away. Only works for a signed-in admin. */
export async function refreshShop(token: string) {
  const { data } = await connect(publicKey(), undefined, String(token)).rpc("am_i_admin");
  if (data === true) updateTag(SHOP_TAG);
}

/** Sends a made-up order alert to the admin who asked for it. */
export async function testAlert(token: string): Promise<string> {
  const db = connect(publicKey(), undefined, String(token));
  const [{ data: allowed }, { data: who }] = await Promise.all([db.rpc("am_i_admin"), db.auth.getUser(String(token))]);
  if (allowed !== true || !who.user?.email) return "Please sign in again.";
  if (!canEmail()) return "Alerts are not set up yet. Add RESEND_API_KEY in Vercel, then redeploy.";
  try {
    await sendEmail({ to: [who.user.email], ...alertEmail({
      reference: "test-alert", name: "Test Customer", email: who.user.email, phone: "08000000000", address: "1 Test Street, Lagos", channel: "website",
      note: "This is a test. Do not ship anything.", items: [{ name: "Test product", quantity: 1, total: 1000 }], delivery: 0, total: 1000,
    }) }, `test-${crypto.randomUUID()}`);
    return `Sent to ${who.user.email}. Check spam if you do not see it.`;
  } catch (e) {
    console.error("test alert failed", e);
    return "The email did not send. Check the Resend key in Vercel.";
  }
}
