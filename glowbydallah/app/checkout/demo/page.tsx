import { notFound } from "next/navigation";
import { Sheet } from "@/components/sheet";
import { orderSummary } from "@/lib/checkout";
import { money } from "@/lib/products";

export default async function DemoCheckout({ searchParams }: { searchParams: Promise<{ ref?: string }> }) {
  const ref = String((await searchParams).ref ?? "");
  const q = await orderSummary(ref);
  if (!q?.demo) notFound();
  return (
    <Sheet>
      <h1 className="text-3xl">Demo payment</h1>
      <p className="mt-3 text-soft">Petalune is a concept store, so this page stands in for Paystack. No card is needed and no money is taken.</p>
      <ul className="mt-7 space-y-2">{q.lines.map((l) => <li key={l.id} className="flex justify-between gap-4"><span>{l.quantity} × {l.name}</span><span className="tabular-nums">{money(l.total)}</span></li>)}
        <li className="flex justify-between"><span>Delivery</span><span>{q.delivery ? money(q.delivery) : "Free"}</span></li>
      </ul>
      <p className="mt-5 flex justify-between border-t border-rose/40 pt-5 text-xl font-semibold"><span>Total</span><span className="tabular-nums">{money(q.total)}</span></p>
      <a className="btn btn-ink mt-8 w-full" href={`/order?reference=${encodeURIComponent(ref)}`}>Finish demo order</a>
      <a className="btn mt-2 w-full" href="/">Back to the shop</a>
    </Sheet>
  );
}
