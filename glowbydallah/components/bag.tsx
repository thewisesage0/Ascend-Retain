"use client";
import Image from "next/image";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { getProduct, limit, money } from "@/lib/products";
import { quote, tidy, type Line } from "@/lib/shop";
import { useAccount } from "./account";
import { silk, worldVars } from "./bits";
import { useStore } from "./store";

type BagApi = { count: number; add: (ids: string[]) => void; open: () => void; clear: () => void };
const Ctx = createContext<BagApi>(null!);
export const useBag = () => useContext(Ctx);

const DIRTY = "petalune-bag-dirty", OWNER = "petalune-bag-owner";

/** Keeps the bag the same on every device a shopper is logged in on. */
function useSync(uid: string | undefined, bag: Line[], set: (l: Line[]) => void) {
  const { db } = useAccount();
  const now = useRef(bag);
  now.current = bag;

  const push = useCallback(async () => {
    if (!uid || !db) return;
    const sent = now.current;
    const { error } = await db.from("profiles").upsert({ id: uid, bag: sent });
    if (!error && now.current === sent) localStorage.removeItem(DIRTY);
  }, [uid, db]);

  const pull = useCallback(async () => {
    if (!uid || !db) return;
    const { data, error } = await db.from("profiles").select("bag").maybeSingle();
    if (error) return;
    const theirs = (data?.bag ?? []) as Line[];
    if (localStorage.getItem(OWNER) !== uid) {
      // First time on this device: keep what is in both bags.
      const all = new Map(theirs.map((l) => [l.id, l.quantity]));
      for (const l of now.current) all.set(l.id, Math.max(l.quantity, all.get(l.id) ?? 0));
      localStorage.setItem(OWNER, uid);
      localStorage.setItem(DIRTY, "1");
      set([...all].map(([id, quantity]) => ({ id, quantity })));
    } else if (localStorage.getItem(DIRTY)) push();
    else if (JSON.stringify(theirs) !== JSON.stringify(now.current)) set(theirs);
  }, [uid, db, push, set]);

  useEffect(() => {
    pull();
    const back = () => { if (document.visibilityState === "visible") pull(); };
    document.addEventListener("visibilitychange", back);
    return () => document.removeEventListener("visibilitychange", back);
  }, [pull]);
  useEffect(() => {
    if (!uid || localStorage.getItem(OWNER) !== uid || !localStorage.getItem(DIRTY)) return;
    const t = setTimeout(push, 500);
    return () => clearTimeout(t);
  }, [uid, bag, push]);
}

export function Bag({ children }: { children: ReactNode }) {
  const shop = useStore();
  const [saved, setItems] = useState<Line[]>([]);
  // Stock can change between visits, so the bag only ever shows what can still be bought.
  const items = tidy(shop, saved);
  const [ready, setReady] = useState(false);
  const { user, db, profile, saveProfile } = useAccount();
  const [step, setStep] = useState<"bag" | "details">("bag");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const dlg = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("petalune-bag") ?? "[]") as Line[];
      setItems(tidy(shop, saved));
    } catch { /* a broken saved bag is just an empty bag */ }
    setReady(true);
    const back = (e: PageTransitionEvent) => e.persisted && setBusy(false);
    addEventListener("pageshow", back);
    return () => removeEventListener("pageshow", back);
  }, []);
  /** Every change the shopper makes goes through here, so it is also sent to their account. */
  const update = (fn: (s: Line[]) => Line[]) => { localStorage.setItem(DIRTY, "1"); setItems(fn); };
  useSync(ready ? user?.id : undefined, saved, setItems);
  useEffect(() => { if (ready) localStorage.setItem("petalune-bag", JSON.stringify(saved)); }, [saved, ready]);

  const open = () => { setStep("bag"); setError(""); if (!dlg.current?.open) dlg.current?.showModal(); };
  const close = () => dlg.current?.close();
  const change = (id: string, by: number) =>
    update((s) => tidy(shop, tidy(shop, s).map((l) => (l.id === id ? { ...l, quantity: l.quantity + by } : l))));
  const add = (ids: string[]) => {
    update((s) => {
      const next = s.map((l) => ({ ...l }));
      for (const id of ids) {
        const hit = next.find((l) => l.id === id);
        if (hit) hit.quantity += 1;
        else next.push({ id, quantity: 1 });
      }
      return tidy(shop, next);
    });
    document.querySelectorAll<HTMLDialogElement>("dialog.modal[open]").forEach((d) => d.close());
    open();
  };

  async function pay(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const customer = { name: String(f.get("name")), email: String(f.get("email")), phone: String(f.get("phone")), address: String(f.get("address")) };
    setBusy(true); setError("");
    try {
      const token = user ? (await db?.auth.getSession())?.data.session?.access_token : undefined;
      // Saving the details is a bonus. If it fails, the order still goes ahead.
      if (user && f.has("remember")) await saveProfile({ name: customer.name, phone: customer.phone, address: customer.address }).catch(() => {});
      const res = await fetch("/api/checkout", {
        method: "POST", headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ items, customer }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      location.href = data.url;
    } catch (err) {
      setError(err instanceof Error && err.message && !(err instanceof TypeError) ? err.message : "You seem to be offline. Please try again.");
      setBusy(false);
    }
  }

  const q = items.length ? quote(shop, items) : null;
  const count = items.reduce((s, l) => s + l.quantity, 0);
  const left = q ? Math.max(0, shop.settings.free_delivery_from - q.subtotal) : 0;

  return (
    <MotionConfig reducedMotion="user">
      <Ctx.Provider value={{ count, add, open, clear: () => update(() => []) }}>
        {children}
        <dialog ref={dlg} className="drawer" aria-label="Your bag" data-lenis-prevent onClick={(e) => e.target === dlg.current && close()}>
          <div className="flex h-full flex-col">
            <header className="flex items-center justify-between px-6 pt-6 pb-4">
              <h2 className="text-2xl">{step === "bag" ? "Your bag" : "Where to?"}</h2>
              <button className="btn bg-blush !min-h-11 !px-5" onClick={step === "bag" ? close : () => setStep("bag")}>{step === "bag" ? "Close" : "Back"}</button>
            </header>

            {!q ? (
              <div className="grid flex-1 place-content-center gap-5 px-8 text-center">
                <p className="display text-xl">Nothing here yet.</p>
                <button className="btn btn-ink" onClick={() => { close(); document.getElementById("shop")?.scrollIntoView({ behavior: "smooth" }); }}>See the shop</button>
              </div>
            ) : step === "bag" ? (
              <>
                <div className="mx-6 rounded-2xl bg-blush p-4 text-sm">
                  <p>{left ? <>Add <b>{money(left)}</b> more for free delivery.</> : <b>Delivery is on us.</b>}</p>
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-petal">
                    <motion.div className="h-full origin-left rounded-full bg-linear-to-r from-rose to-hot" initial={false} animate={{ scaleX: Math.min(1, q.subtotal / Math.max(1, shop.settings.free_delivery_from)) }} transition={{ duration: 0.9, ease: silk }} />
                  </div>
                </div>
                <ul className="flex-1 space-y-4 overflow-auto px-6 py-5">
                  <AnimatePresence initial={false}>
                    {q.lines.map((l) => {
                      const p = getProduct(shop, l.id)!;
                      return (
                        <motion.li key={l.id} layout exit={{ opacity: 0, x: 80 }} transition={{ duration: 0.5, ease: silk }} className="flex items-center gap-4">
                          <div className="card !rounded-2xl grid grid-cols-1 grid-rows-1 size-24 shrink-0 place-items-center p-2" style={worldVars(p)}>
                            <Image src={p.image} alt="" width={80} height={80} unoptimized className="h-full w-full object-contain" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold">{p.name}</p>
                            <p className="text-sm text-soft">{p.size}</p>
                            <div className="mt-2 inline-flex items-center rounded-full bg-blush">
                              <button className="size-11 rounded-full text-lg" aria-label={`Remove one ${p.name}`} onClick={() => change(l.id, -1)}>−</button>
                              <span className="w-6 text-center tabular-nums">{l.quantity}</span>
                              <button className="size-11 rounded-full text-lg disabled:opacity-30" disabled={l.quantity >= limit(p)} aria-label={`Add one ${p.name}`} onClick={() => change(l.id, 1)}>+</button>
                            </div>
                          </div>
                          <p className="tabular-nums">{money(l.total)}</p>
                        </motion.li>
                      );
                    })}
                  </AnimatePresence>
                </ul>
                <footer className="border-t border-petal px-6 py-5">
                  <Totals q={q} />
                  <button className="btn btn-ink mt-4 w-full" onClick={() => setStep("details")}>Continue</button>
                </footer>
              </>
            ) : (
              <form onSubmit={pay} className="flex flex-1 flex-col overflow-hidden">
                <div key={profile ? "saved" : "blank"} className="flex-1 space-y-4 overflow-auto px-6 py-2">
                  {user === null && <p className="rounded-2xl bg-blush px-4 py-3 text-sm">Shopped here before? <a href="/account" className="font-semibold underline underline-offset-4">Log in</a> to fill this in. You can also carry on as a guest.</p>}
                  {([
                    ["name", "Full name", "name", "text"], ["email", "Email", "email", "email"], ["phone", "Phone", "tel", "tel"],
                  ] as const).map(([name, label, ac, type]) => (
                    <label key={name} className="block text-sm font-medium">{label}
                      <input className="field mt-1.5 font-normal" name={name} type={type} defaultValue={name === "email" ? user?.email : profile?.[name]} autoComplete={ac} required minLength={name === "phone" ? 7 : 2} maxLength={name === "phone" ? 20 : 80} />
                    </label>
                  ))}
                  <label className="block text-sm font-medium">Delivery address
                    <textarea className="field mt-1.5 font-normal" name="address" rows={3} defaultValue={profile?.address} autoComplete="street-address" placeholder="Street, city, state" required minLength={8} maxLength={240} />
                  </label>
                  {user && <label className="flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" name="remember" defaultChecked className="size-5 accent-hot" />Save these details for next time</label>}
                </div>
                <footer className="border-t border-petal px-6 py-5">
                  <Totals q={q} />
                  {error && <p role="alert" className="mt-3 rounded-2xl bg-petal px-4 py-3 text-sm">{error}</p>}
                  <button className="btn btn-ink mt-4 w-full" disabled={busy}>{busy ? "Opening payment…" : `Pay ${money(q.total)} with Paystack`}</button>
                  {shop.demo && <p className="mt-3 text-center text-sm text-soft">Concept store. No money is taken.</p>}
                </footer>
              </form>
            )}
          </div>
        </dialog>
      </Ctx.Provider>
    </MotionConfig>
  );
}

function Totals({ q }: { q: ReturnType<typeof quote> }) {
  return (
    <dl className="grid grid-cols-[1fr_auto] gap-y-1 tabular-nums">
      <dt className="text-soft">Delivery</dt><dd className="text-right">{q.delivery ? money(q.delivery) : "Free"}</dd>
      <dt className="font-semibold">Total</dt><dd className="text-right text-lg font-semibold">{money(q.total)}</dd>
    </dl>
  );
}
