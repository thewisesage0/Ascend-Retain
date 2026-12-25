import { createHash } from "node:crypto";
import { z } from "zod";
import { canEmail, sendEmail } from "./alert.ts";
import { connect } from "./db.ts";

const RETRY = "The code did not send. Please try again in a minute.";

/** Email login needs one key to make the code and one to send it. */
export const canLogin = () => !!process.env.SUPABASE_SECRET_KEY && canEmail();

export function codeEmail(code: string) {
  return {
    subject: `${code} is your GlowbyDallah code`,
    html: `<!doctype html><html lang="en"><body style="margin:0;padding:24px 12px;background:#ffe6ee;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.5;color:#3a0a1e">
<div style="max-width:440px;margin:0 auto;padding:28px;background:#ffffff;border-radius:24px;text-align:center">
<p style="margin:0;color:#d81e5b;font-weight:bold">glowbydallah</p>
<h1 style="margin:12px 0 18px;font-size:24px;line-height:1.2">Here is your code.</h1>
<p style="margin:0;padding:18px;background:#fff4f7;border-radius:16px;font-size:32px;font-weight:bold;letter-spacing:6px">${code}</p>
<p style="margin:18px 0 0;color:#7d4a5e">Type it on the GlowbyDallah site to log in. Do not share it with anyone. If you did not ask for it, you can ignore this email.</p>
</div></body></html>`,
    text: `Your GlowbyDallah code is ${code}\n\nType it on the GlowbyDallah site to log in. Do not share it with anyone. If you did not ask for it, you can ignore this email.`,
  };
}

/** Emails a login code. Returns a message for the shopper if it could not, or null if it went out. */
export async function emailCode(input: string, visitor: string): Promise<string | null> {
  const parsed = z.email().max(120).safeParse(String(input).trim().toLowerCase());
  if (!parsed.success) return "Please check that email address.";
  const email = parsed.data;
  if (!canLogin()) return "Email login is not switched on yet. You can still check out as a guest.";
  try {
    const db = connect(process.env.SUPABASE_SECRET_KEY!);
    const { data: allowed, error } = await db.rpc("may_send_code", { p_email: email, p_visitor: createHash("sha256").update(visitor).digest("hex") });
    if (error) throw error;
    if (allowed === "wait") return "We just sent you a code. Please wait a minute before asking for another.";
    if (allowed !== "ok") return "Too many codes were sent. Please try again later, or check out as a guest.";
    // Makes the account if this is the person's first visit.
    const made = await db.auth.admin.generateLink({ type: "magiclink", email });
    const code = made.data.properties?.email_otp;
    if (made.error || !code) throw made.error ?? new Error("no code returned");
    await sendEmail({ to: [email], ...codeEmail(code) }, `code-${crypto.randomUUID()}`);
    return null;
  } catch (e) {
    console.error("login code failed", e instanceof Error ? e.message : e);
    return RETRY;
  }
}
