import { after } from "next/server";
import { ClearBag } from "@/components/clear-bag";
import { Sheet } from "@/components/sheet";
import { TrackOrder } from "@/components/track-order";
import { alertPaid } from "@/lib/alert";
import { orderStatus } from "@/lib/checkout";
import { canLogin } from "@/lib/login";
import { money } from "@/lib/products";

const COPY = {
  paid: ["Thank you.", "Your payment came through and your order is in. Paystack will email your receipt."],
  demo: ["That is how it works.", "Your demo order is finished and saved. Petalune is a concept store, so no money was taken and nothing will be shipped."],
  pending: ["Almost there.", "Your payment has not finished yet. If you just paid, refresh this page in a minute."],
  failed: ["That did not go through.", "The payment failed. Your bag is still saved, so you can try again."],
  unknown: ["We could not find that order.", "Check the link, or refresh the page in a minute."],
} as const;

export default async function OrderPage({ searchParams }: { searchParams: Promise<{ reference?: string }> }) {
  const reference = String((await searchParams).reference ?? "");
  const { state, total } = await orderStatus(reference);
  // Backup for the webhook. Runs after the page is sent, so the shopper never waits for it.
  if (state === "paid") after(() => alertPaid(reference).catch((e) => console.error("order alert failed", e)));
  const [title, text] = COPY[state];
  return (
    <Sheet>
      {(state === "paid" || state === "demo") && <ClearBag />}
      <h1 className="text-3xl">{title}</h1>
      <p className="mt-4 text-lg leading-relaxed">{text}</p>
      {total && <p className="mt-5 text-xl font-semibold">{money(total)}</p>}
      {state !== "unknown" && <p className="mt-5 text-sm text-soft">Order reference: <span className="select-all break-all">{reference}</span></p>}
      {(state === "paid" || state === "demo") && <TrackOrder login={canLogin()} />}
      <a className="btn mt-4 w-full bg-white" href="/">Back to the shop</a>
    </Sheet>
  );
}
