import { siteUrl } from "./checkout.ts";
import { connect } from "./db.ts";
import { money } from "./products.ts";

export type AlertOrder = {
  reference: string; name: string; email: string; phone: string; address: string; note: string; channel: string;
  items: { name: string; quantity: number; total: number }[]; delivery: number; total: number;
};

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** The email itself. Customer details are typed by strangers, so everything is escaped. */
export function alertEmail(o: AlertOrder) {
  const row = (a: string, b: string, bold = "") => `<tr><td style="padding:6px 0;${bold}">${a}</td><td align="right" style="padding:6px 0 6px 16px;white-space:nowrap;${bold}">${b}</td></tr>`;
  const admin = `${siteUrl()}/admin`;
  const delivery = o.delivery ? money(o.delivery) : "Free";
  const from = o.channel === "ai-chat" ? "AI chat" : "the website";
  return {
    subject: `New order: ${money(o.total)} from ${o.name.replace(/\s+/g, " ")}`,
    html: `<!doctype html><html lang="en"><body style="margin:0;padding:24px 12px;background:#ffe6ee;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.5;color:#3a0a1e">
<div style="max-width:520px;margin:0 auto;padding:28px;background:#ffffff;border-radius:24px">
<p style="margin:0;color:#d81e5b;font-weight:bold">glowbydallah</p>
<h1 style="margin:12px 0 4px;font-size:26px;line-height:1.2">You have a new order.</h1>
<p style="margin:0 0 20px;color:#7d4a5e">Paid, and ready to pack. It came from ${from}.</p>
${o.note ? `<p style="margin:0 0 20px;padding:12px 16px;background:#ffd3e0;border-radius:12px;font-weight:bold">${esc(o.note)}</p>` : ""}
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="font-size:16px">${o.items.map((l) => row(`${l.quantity} &times; ${esc(l.name)}`, money(l.total))).join("")}${row("Delivery", delivery)}${row("Total", money(o.total), "font-weight:bold;border-top:1px solid #ffd3e0;")}</table>
<h2 style="margin:24px 0 4px;font-size:18px">Deliver to</h2>
<p style="margin:0">${esc(o.name)}<br>${esc(o.address).replace(/\n/g, "<br>")}<br>${esc(o.phone)}<br>${esc(o.email)}</p>
<p style="margin:26px 0 0"><a href="${admin}" style="display:inline-block;padding:14px 26px;background:#3a0a1e;color:#ffffff;border-radius:99px;text-decoration:none;font-weight:bold">Open the order</a></p>
<p style="margin:22px 0 0;font-size:13px;color:#7d4a5e">Reply to this email to write to the customer. Reference: ${esc(o.reference)}</p>
</div></body></html>`,
    text: [`You have a new order from ${from}. It is paid and ready to pack.`, o.note, o.items.map((l) => `${l.quantity} x ${l.name}: ${money(l.total)}`).join("\n") + `\nDelivery: ${delivery}\nTotal: ${money(o.total)}`,
      `Deliver to:\n${o.name}\n${o.address}\n${o.phone}\n${o.email}`, `Open the order: ${admin}`, `Reference: ${o.reference}`].filter(Boolean).join("\n\n"),
  };
}

export const canEmail = () => !!process.env.RESEND_API_KEY && !!process.env.ALERT_FROM;

type Email = { to: string[]; subject: string; html: string; text: string; reply_to?: string };

/** The key stops Resend sending the same email twice if two requests arrive together. */
export async function sendEmail(email: Email, key: string) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json", "Idempotency-Key": key },
    body: JSON.stringify({ from: process.env.ALERT_FROM, ...email }),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Resend answered ${res.status}: ${(await res.text()).slice(0, 200)}`);
}

/** Tells the admins about a paid order, once. Throws if it could not, so the caller can try again later. */
export async function alertPaid(reference: string) {
  if (!canEmail()) return console.warn("order alert skipped: RESEND_API_KEY or ALERT_FROM is missing");
  const db = connect(process.env.SUPABASE_SECRET_KEY!);
  const { data, error } = await db.rpc("order_to_alert", { p_reference: reference });
  if (error) throw new Error(`Could not read order ${reference} for its alert: ${error.message}`);
  if (!data?.to?.length) return; // Already sent, or nobody to tell.
  await sendEmail({ to: data.to, reply_to: data.order.email, ...alertEmail(data.order) }, `order-${reference}`);
  const done = await db.from("orders").update({ alerted_at: new Date().toISOString() }).eq("reference", reference);
  if (done.error) console.error("alert sent but not marked", reference, done.error.message);
}
