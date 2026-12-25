"use client";
import { useEffect, useState, type FormEvent } from "react";
import { money } from "@/lib/products";
import { useAccount } from "./account";
import { useBag } from "./bag";
import { Drop } from "./bits";
import { SignIn } from "./sign-in";

type Order = { reference: string; created_at: string; status: string; demo: boolean; channel: string; items: { id: string; name: string; quantity: number }[]; delivery: number; total: number; address: string | null };
const STEPS = ["paid", "packed", "shipped", "delivered"];
const LABEL: Record<string, string> = { paid: "Paid. We are getting it ready.", packed: "Packed, and waiting to go out.", shipped: "On its way to you.", delivered: "Delivered.", cancelled: "Cancelled." };
const panel = "rounded-[32px] bg-white p-6 md:p-8 shadow-[0_12px_40px_-24px_#b0204f80]";

export function AccountPage() {
  const { user, load, signOut } = useAccount();
  const { count, open } = useBag();
  useEffect(() => { load(); }, [load]);
  return (
    <main className="min-h-svh bg-[radial-gradient(60%_40%_at_80%_0%,#ffb0c8,transparent),linear-gradient(165deg,#fff4f7,#ffd3e0)] px-4 py-5 md:px-8">
      <div className="mx-auto max-w-[1040px]">
        <header className="flex items-center justify-between gap-3">
          <a href="/" className="display flex min-h-12 items-center gap-2 !font-normal"><Drop className="size-4 text-hot" />glowbydallah</a>
          <button onClick={open} className="glass flex min-h-12 items-center gap-2.5 rounded-full pl-5 pr-2 font-medium" aria-label={`Open bag, ${count} items`}>Bag <span className="grid h-8 min-w-8 place-items-center rounded-full bg-ink px-2 text-sm text-white tabular-nums">{count}</span></button>
        </header>
        {user === undefined ? <p className="py-24 text-center">Loading…</p> : !user ? (
          <div className={`${panel} mx-auto mt-10 max-w-[440px] md:mt-16`}>
            <h1 className="text-3xl">Come on in.</h1>
            <p className="mt-3 mb-6 text-soft">Log in with your email to see your orders, including ones you made in ChatGPT or Claude. There is no password to remember.</p>
            <SignIn />
          </div>
        ) : (
          <>
            <div className="mt-10 mb-7 flex flex-wrap items-end justify-between gap-4 px-1">
              <div className="min-w-0"><h1 className="text-[clamp(2rem,5vw,3.6rem)]">Your account</h1><p className="mt-2 break-all text-soft">{user.email}</p></div>
              <button className="btn bg-white" onClick={signOut}>Log out</button>
            </div>
            <div className="grid items-start gap-5 pb-20 md:grid-cols-[1.15fr_1fr]"><Orders /><Details /></div>
          </>
        )}
      </div>
    </main>
  );
}

function Orders() {
  const { db, user } = useAccount();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => { db?.rpc("my_orders").then(({ data, error }) => { setFailed(!!error); if (!error) setOrders(data as Order[]); }); }, [db, user]);
  return (
    <section className={panel} aria-label="Your orders">
      <h2 className="text-2xl">Orders</h2>
      {failed ? <p role="alert" className="mt-4">Your orders did not load. Please refresh the page.</p>
        : !orders ? <p className="mt-4">Loading…</p>
        : !orders.length ? <><p className="mt-4 text-soft">No orders yet. Any order made with this email will show here.</p><a href="/#shop" className="btn btn-ink mt-6">See the shop</a></>
        : (
          <ul className="mt-5 divide-y divide-petal">
            {orders.map((o) => {
              const at = STEPS.indexOf(o.status);
              return (
                <li key={o.reference} className="py-5 first:pt-0 last:pb-0">
                  <div className="flex justify-between gap-4"><b>{new Date(o.created_at).toLocaleDateString("en-NG", { dateStyle: "long" })}</b><b className="tabular-nums">{money(o.total)}</b></div>
                  <p className="mt-1">{o.items.map((l) => `${l.quantity} × ${l.name}`).join(", ")}</p>
                  {o.channel === "ai-chat" && <p className="mt-1 text-sm text-soft">Ordered in an AI chat</p>}
                  {!o.demo && at >= 0 && <div aria-hidden className="mt-4 flex gap-1.5">{STEPS.map((s, i) => <i key={s} className={`h-1.5 flex-1 rounded-full ${i <= at ? "bg-hot" : "bg-petal"}`} />)}</div>}
                  <p className="mt-2 text-sm font-medium">{o.demo ? "Test order. Nothing will be shipped." : LABEL[o.status]}</p>
                  {o.address && <p className="mt-1 text-sm text-soft">To {o.address}</p>}
                  <p className="mt-1 break-all text-xs text-soft">{o.reference}</p>
                </li>
              );
            })}
          </ul>
        )}
    </section>
  );
}

function Details() {
  const { db, profile, saveProfile, signOut } = useAccount();
  const [note, setNote] = useState("");
  const [sure, setSure] = useState(false);
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const text = (k: string) => String(f.get(k)).trim();
    setNote("Saving…");
    await saveProfile({ name: text("name"), phone: text("phone"), address: text("address") }).then(() => setNote("Saved."), () => setNote("That was not saved. Please try again."));
  }
  async function remove() {
    const { error } = await db!.rpc("delete_my_account");
    if (error) return setNote("Your account was not deleted. Please try again.");
    await signOut();
  }
  return (
    <section className={panel} aria-label="Your details">
      <h2 className="text-2xl">Delivery details</h2>
      <p className="mt-2 text-sm text-soft">We fill these in for you at checkout.</p>
      <form key={profile ? "saved" : "blank"} onSubmit={save} className="mt-5 space-y-4">
        <label className="block text-sm font-medium">Full name<input className="field mt-1.5" name="name" autoComplete="name" maxLength={80} defaultValue={profile?.name} /></label>
        <label className="block text-sm font-medium">Phone<input className="field mt-1.5" name="phone" type="tel" autoComplete="tel" maxLength={20} defaultValue={profile?.phone} /></label>
        <label className="block text-sm font-medium">Delivery address<textarea className="field mt-1.5" name="address" rows={3} autoComplete="street-address" maxLength={240} defaultValue={profile?.address} /></label>
        <button className="btn btn-ink w-full">Save details</button>
      </form>
      <p role="status" className="mt-3 min-h-6 text-sm">{note}</p>
      <div className="mt-3 border-t border-petal pt-4 text-sm">
        {!sure ? <button className="min-h-11 underline underline-offset-4" onClick={() => setSure(true)}>Delete my account</button> : (
          <><p>This removes your login, saved details and bag. The shop keeps a record of past orders.</p>
            <div className="mt-3 flex gap-2"><button className="btn bg-petal" onClick={remove}>Yes, delete it</button><button className="btn bg-blush" onClick={() => setSure(false)}>Keep it</button></div></>
        )}
      </div>
    </section>
  );
}
