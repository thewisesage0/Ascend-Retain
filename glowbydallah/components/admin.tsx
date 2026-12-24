"use client";
import { createClient, type Session } from "@supabase/supabase-js";
import Image from "next/image";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { refreshShop, testAlert } from "@/app/admin/actions";
import { FEELS, GOALS, money, type Row, type Settings } from "@/lib/products";
import { Drop, worldVars } from "./bits";

type Order = {
  reference: string; created_at: string; paid_at: string | null; status: string; demo: boolean; channel: string;
  name: string; email: string; phone: string; address: string; note: string;
  items: { id: string; name: string; quantity: number; total: number }[]; delivery: number; total: number;
};
const connect = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { storageKey: "glow-admin" } });
const WORLDS = [["#fffafb", "#ffd3e0", "#ff9dbc"], ["#ffd0de", "#ff93b3", "#f5628f"], ["#fff0f5", "#ffb9ce", "#ff7ea4"], ["#ffffff", "#ffe6ee", "#ffb6cd"], ["#ffd9ec", "#ff9fcb", "#ef5fa2"]];
const STEPS = ["Not part of a routine", "1. Cleanse", "2. Mist or tone", "3. Serum or treatment", "4. Moisturise", "5. Body"];
const TAGS: Record<string, string> = { dry: "Dry skin", oily: "Oily skin", sensitive: "Sensitive skin", balanced: "Balanced skin", glow: "More glow", calm: "More calm", clear: "A cleaner feel", soft: "Softer all over" };
const BLANK: Row = { id: "", word: "", name: "", kind: "", size: "", price: 0, line: "", about: "", how: "", ingredients: [], good_for: [], image: "", world: WORLDS[0], stock: 0, active: true, in_hero: false, sort: 100, routine_step: null };
const panel = "rounded-3xl bg-white p-5 md:p-7 shadow-[0_12px_40px_-24px_#b0204f80]";

export function Admin({ demo }: { demo: boolean }) {
  const [db] = useState(connect);
  const [session, setSession] = useState<Session | null>();
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [tab, setTab] = useState<"Orders" | "Products" | "Settings">("Orders");
  const user = session?.user.id;

  useEffect(() => {
    const { data } = db.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, [db]);
  useEffect(() => {
    setAllowed(null);
    // Outside the auth callback, because Supabase calls made inside it can lock up.
    if (user) db.rpc("am_i_admin").then(({ data, error }) => setAllowed(!error && data === true));
  }, [db, user]);

  const published = useCallback(async () => {
    const token = (await db.auth.getSession()).data.session?.access_token;
    if (token) await refreshShop(token).catch(() => {});
  }, [db]);

  return (
    <main className="min-h-svh bg-[linear-gradient(165deg,#fff4f7,#ffd3e0)] px-4 py-5 md:px-8">
      <div className="mx-auto max-w-[1000px]">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <a href="/" className="display flex min-h-12 items-center gap-2 !font-normal"><Drop className="size-4 text-hot" />glowbydallah</a>
          {session && <button className="min-h-11 px-2 underline underline-offset-4" onClick={() => db.auth.signOut()}>Sign out</button>}
        </header>

        {session === undefined || (session && allowed === null) ? <p className="py-20 text-center">Loading…</p>
          : !session ? <SignIn db={db} />
          : !allowed ? <div className={`${panel} mx-auto mt-16 max-w-[440px]`}><h1 className="text-2xl">No access</h1><p className="mt-3">{session.user.email} is not on the admin list for this shop.</p></div>
          : (
            <>
              {demo && <p className="mt-4 rounded-2xl bg-petal px-5 py-4"><b>Test mode.</b> Orders are saved here, but no money is taken. The setup guide explains how to switch on real payments.</p>}
              <nav aria-label="Admin" className="glass mt-5 inline-flex rounded-full p-1.5">
                {(["Orders", "Products", "Settings"] as const).map((t) => <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)} className={`min-h-11 rounded-full px-5 font-semibold ${tab === t ? "bg-ink text-white" : ""}`}>{t}</button>)}
              </nav>
              <div className="mt-6 pb-20">
                {tab === "Orders" ? <Orders db={db} /> : tab === "Products" ? <Products db={db} published={published} /> : <SettingsForm db={db} published={published} />}
              </div>
            </>
          )}
      </div>
    </main>
  );
}

type Db = ReturnType<typeof connect>;
type Section = { db: Db; published: () => Promise<void> };

function SignIn({ db }: { db: Db }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true); setError("");
    const { error } = await db.auth.signInWithPassword({ email: String(f.get("email")).trim(), password: String(f.get("password")) });
    if (error) setError(error.code === "invalid_credentials" ? "That email or password is not right." : error.message);
    setBusy(false);
  }
  return (
    <form onSubmit={submit} className={`${panel} mx-auto mt-12 max-w-[440px] space-y-4`}>
      <h1 className="text-3xl">Welcome back.</h1>
      <label className="block text-sm font-medium">Email<input className="field mt-1.5" name="email" type="email" autoComplete="username" required /></label>
      <label className="block text-sm font-medium">Password<input className="field mt-1.5" name="password" type="password" autoComplete="current-password" required /></label>
      {error && <p role="alert" className="rounded-2xl bg-petal px-4 py-3 text-sm">{error}</p>}
      <button className="btn btn-ink w-full" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}

const NAMES: Record<string, string> = { pending: "Not paid", paid: "Paid, to pack", packed: "Packed", shipped: "On its way", delivered: "Delivered", cancelled: "Cancelled" };

function Orders({ db }: { db: Db }) {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [show, setShow] = useState<"To do" | "Done" | "Not paid" | "Test">("To do");
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    const { data, error } = await db.from("orders").select("*").order("created_at", { ascending: false }).limit(300);
    if (error) setError("Orders did not load. Check your connection and refresh."); else { setOrders(data as Order[]); setError(""); }
  }, [db]);
  useEffect(() => { load(); addEventListener("focus", load); return () => removeEventListener("focus", load); }, [load]);

  const group = (o: Order) => (o.demo ? "Test" : ["paid", "packed", "shipped"].includes(o.status) ? "To do" : o.paid_at ? "Done" : "Not paid");
  async function move(o: Order, status: string) {
    const { error } = await db.from("orders").update({ status }).eq("reference", o.reference);
    if (error) setError("That change was not saved. Please try again."); else load();
  }
  const list = orders?.filter((o) => group(o) === show) ?? [];

  return (
    <section aria-label="Orders">
      <div className="mb-4 flex flex-wrap gap-2">
        {(["To do", "Done", "Not paid", "Test"] as const).map((g) => (
          <button key={g} aria-pressed={show === g} onClick={() => setShow(g)} className={`min-h-11 rounded-full px-4 text-sm font-semibold ${show === g ? "bg-hot text-white" : "bg-white"}`}>{g} ({orders?.filter((o) => group(o) === g).length ?? 0})</button>
        ))}
      </div>
      {error && <p role="alert" className="mb-4 rounded-2xl bg-petal px-4 py-3">{error}</p>}
      {orders && !list.length && <p className={panel}>Nothing here right now.</p>}
      <ul className="space-y-4">
        {list.map((o) => (
          <li key={o.reference} className={panel}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div><h2 className="text-xl">{o.name}</h2><p className="text-sm text-soft">{new Date(o.created_at).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" })}, from {o.channel === "ai-chat" ? "AI chat" : "the website"}</p></div>
              <p className="text-xl font-semibold tabular-nums">{money(o.total)}</p>
            </div>
            {o.note && <p className="mt-3 rounded-2xl bg-petal px-4 py-3 font-medium">{o.note}</p>}
            <ul className="mt-4 space-y-1">{o.items.map((l) => <li key={l.id}>{l.quantity} × {l.name}</li>)}</ul>
            <p className="mt-4 whitespace-pre-line">{o.address}</p>
            <p className="mt-1 flex flex-wrap gap-x-5"><a className="inline-flex min-h-11 items-center underline underline-offset-4" href={`tel:${o.phone.replace(/[^+\d]/g, "")}`}>{o.phone}</a><a className="inline-flex min-h-11 items-center break-all underline underline-offset-4" href={`mailto:${o.email}`}>{o.email}</a></p>
            {o.paid_at ? (
              <label className="mt-3 block max-w-[260px] text-sm font-medium">Status
                <select className="field mt-1.5" value={o.status} onChange={(e) => move(o, e.target.value)}>{Object.entries(NAMES).filter(([k]) => k !== "pending").map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
              </label>
            ) : <p className="mt-2 text-sm text-soft">{o.demo ? "Test order. Do not ship." : "Not paid. Do not ship."}</p>}
            <p className="mt-3 break-all text-xs text-soft">{o.reference}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Products({ db, published }: Section) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [edit, setEdit] = useState<Row | null>(null);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    const { data, error } = await db.from("products").select("*").order("sort").order("id");
    if (error) setError("Products did not load. Check your connection and refresh."); else setRows(data as Row[]);
  }, [db]);
  useEffect(() => { load(); }, [load]);
  if (edit) return <ProductForm db={db} row={edit} taken={rows?.map((r) => r.id) ?? []} done={async (saved) => { if (saved) { await load(); published(); } setEdit(null); scrollTo(0, 0); }} />;
  return (
    <section aria-label="Products">
      <button className="btn btn-ink mb-4" onClick={() => setEdit({ ...BLANK, sort: Math.max(0, ...(rows ?? []).map((r) => r.sort)) + 10 })}>Add a product</button>
      {error && <p role="alert" className="mb-4 rounded-2xl bg-petal px-4 py-3">{error}</p>}
      <ul className="space-y-3">
        {rows?.map((p) => (
          <li key={p.id}>
            <button onClick={() => { setEdit(p); scrollTo(0, 0); }} className={`${panel} flex w-full items-center gap-4 !p-3 text-left`} aria-label={`Edit ${p.name}`}>
              <span className="card !rounded-2xl grid size-20 shrink-0 grid-cols-1 grid-rows-1 place-items-center p-2" style={worldVars(p)}><Image src={p.image} alt="" width={70} height={70} unoptimized className="h-full w-full object-contain" /></span>
              <span className="flex-1"><b className="block text-lg">{p.name}</b><span>{money(p.price)}</span></span>
              <span className="pr-2 text-right text-sm font-medium">{!p.active ? "Hidden" : p.stock ? `${p.stock} in stock` : "Sold out"}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Shrinks a phone photo before upload, and keeps see-through backgrounds. */
async function shrink(file: File): Promise<Blob> {
  const img = await createImageBitmap(file);
  const k = Math.min(1, 1100 / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("empty"))), "image/webp", 0.86));
}

function ProductForm({ db, row, taken, done }: { db: Db; row: Row; taken: string[]; done: (saved: boolean) => void }) {
  const isNew = !row.id;
  const [file, setFile] = useState<File | null>(null);
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : row.image), [file, row.image]);
  const [world, setWorld] = useState(row.world);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const text = (k: string) => String(f.get(k) ?? "").trim();
    setBusy(true); setError("");
    try {
      let id = row.id;
      if (isNew) {
        const base = text("name").toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "product";
        id = base;
        for (let n = 2; taken.includes(id); n++) id = `${base}-${n}`;
      }
      let image = row.image;
      if (file) {
        const blob = await shrink(file).catch(() => { throw new Error("That photo could not be read. Try a JPG or PNG."); });
        const path = `${id}-${Date.now()}.${blob.type.split("/")[1]}`;
        const { error } = await db.storage.from("products").upload(path, blob, { contentType: blob.type, cacheControl: "31536000" });
        if (error) throw new Error("The photo did not upload. Please try again.");
        image = db.storage.from("products").getPublicUrl(path).data.publicUrl;
      }
      if (!image) throw new Error("Please add a photo.");
      const next = {
        name: text("name"), kind: text("kind"), size: text("size"), price: Number(text("price")), stock: Number(text("stock")),
        line: text("line"), about: text("about"), how: text("how"), word: text("word").toLowerCase(),
        ingredients: text("ingredients").split(",").map((s) => s.trim()).filter(Boolean),
        good_for: f.getAll("good_for").map(String), routine_step: Number(text("routine_step")) || null, sort: Number(text("sort")),
        active: f.has("active"), in_hero: f.has("in_hero"), image, world,
      };
      const { data, error } = isNew
        ? await db.from("products").insert({ id, ...next }).select("id")
        // Only sends the stock when it was edited, so a sale made while this form was open is not undone.
        : await db.from("products").update(next.stock === row.stock ? { ...next, stock: undefined } : next).eq("id", id).select("id");
      if (error || !data?.length) throw new Error("The product was not saved. Please check the details and try again.");
      done(true);
    } catch (err) { setError(err instanceof Error ? err.message : "Something went wrong. Please try again."); setBusy(false); }
  }

  const input = (name: keyof Row, label: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="block text-sm font-medium">{label}<input className="field mt-1.5" name={name} defaultValue={isNew && typeof row[name] === "number" && name !== "sort" ? "" : String(row[name])} {...extra} /></label>
  );
  const check = (name: "active" | "in_hero", label: string) => (
    <label className="flex min-h-11 items-center gap-3"><input type="checkbox" name={name} defaultChecked={row[name]} className="size-5 accent-hot" />{label}</label>
  );
  return (
    <form onSubmit={save} className={`${panel} space-y-5`}>
      <div className="flex items-center justify-between gap-3"><h2 className="text-2xl">{isNew ? "New product" : row.name}</h2><button type="button" className="btn bg-blush" onClick={() => done(false)}>Back</button></div>
      <div className="flex flex-wrap items-center gap-5">
        <span className="card grid h-44 w-36 grid-cols-1 grid-rows-1 place-items-center p-3" style={worldVars({ world })}>{preview && <Image src={preview} alt="" width={140} height={170} unoptimized className="h-full w-full object-contain" />}</span>
        <div className="space-y-3">
          <label className="block text-sm font-medium">Photo<input type="file" accept="image/png,image/jpeg,image/webp" className="mt-1.5 block max-w-full text-sm" onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></label>
          <p className="max-w-[34ch] text-sm text-soft">A PNG with no background looks best.</p>
          <div className="flex gap-2" role="group" aria-label="Card colour">{WORLDS.map((w, i) => <button key={i} type="button" aria-label={`Colour ${i + 1}`} aria-pressed={w.join() === world.join()} onClick={() => setWorld(w)} className="size-11 rounded-full border-2 border-petal aria-pressed:border-ink" style={{ background: `linear-gradient(${w.join(",")})` }} />)}</div>
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {input("name", "Name", { required: true, maxLength: 60 })}
        {input("kind", "What it is, for example: Hydrating serum", { maxLength: 60 })}
        {input("price", "Price in naira", { required: true, type: "number", min: 1, max: 10000000, step: 1, inputMode: "numeric" })}
        {input("stock", "How many you have", { required: true, type: "number", min: 0, max: 100000, step: 1, inputMode: "numeric" })}
        {input("size", "Size, for example: 30 ml", { maxLength: 30 })}
        {input("line", "Short headline", { maxLength: 80 })}
      </div>
      <label className="block text-sm font-medium">About it<textarea className="field mt-1.5" name="about" rows={3} maxLength={400} defaultValue={row.about} /></label>
      <label className="block text-sm font-medium">How to use it<textarea className="field mt-1.5" name="how" rows={2} maxLength={400} defaultValue={row.how} /></label>
      <label className="block text-sm font-medium">Main ingredients, with commas between them<input className="field mt-1.5" name="ingredients" defaultValue={row.ingredients.join(", ")} /></label>
      <fieldset><legend className="text-sm font-medium">Suggest it in the skin quiz for</legend>
        <div className="mt-1 grid grid-cols-2 gap-x-4 md:grid-cols-4">{[...FEELS, ...GOALS].map((t) => <label key={t} className="flex min-h-11 items-center gap-2.5 text-sm"><input type="checkbox" name="good_for" value={t} defaultChecked={row.good_for.includes(t)} className="size-5 accent-hot" />{TAGS[t]}</label>)}</div>
      </fieldset>
      <div className="grid gap-4 md:grid-cols-3">
        <label className="block text-sm font-medium">Place in a routine<select className="field mt-1.5" name="routine_step" defaultValue={row.routine_step ?? 0}>{STEPS.map((s, i) => <option key={s} value={i}>{s}</option>)}</select></label>
        {input("word", "Big word behind it, 8 letters at most", { required: true, maxLength: 8 })}
        {input("sort", "Order in the shop, lowest first", { required: true, type: "number", step: 1 })}
      </div>
      <div>{check("active", "Show in the shop")}{check("in_hero", "Show in the big opening slideshow")}</div>
      {error && <p role="alert" className="rounded-2xl bg-petal px-4 py-3">{error}</p>}
      <button className="btn btn-ink w-full md:w-auto" disabled={busy}>{busy ? "Saving…" : "Save product"}</button>
    </form>
  );
}

function SettingsForm({ db, published }: Section) {
  const [s, setS] = useState<Settings | null>(null);
  const [note, setNote] = useState("");
  const [mail, setMail] = useState("");
  useEffect(() => { db.from("settings").select("delivery_fee, free_delivery_from, listed").single().then(({ data }) => (data ? setS(data as Settings) : setNote("Settings did not load. Please refresh."))); }, [db]);
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setNote("Saving…");
    const { data, error } = await db.from("settings").update({ delivery_fee: Number(f.get("fee")), free_delivery_from: Number(f.get("free")), listed: f.has("listed") }).eq("id", true).select("id");
    if (error || !data?.length) return setNote("That was not saved. Please try again.");
    await published();
    setNote("Saved. The shop is updated.");
  }
  async function test() {
    setMail("Sending…");
    const token = (await db.auth.getSession()).data.session?.access_token;
    setMail(await testAlert(token ?? "").catch(() => "That did not work. Check your connection and try again."));
  }
  if (!s) return <p>{note || "Loading…"}</p>;
  return (
    <div className="max-w-[520px] space-y-4">
    <form onSubmit={save} className={`${panel} space-y-5`}>
      <h2 className="text-2xl">Delivery</h2>
      <label className="block text-sm font-medium">Delivery price in naira<input className="field mt-1.5" name="fee" type="number" min={0} step={1} required defaultValue={s.delivery_fee} /></label>
      <label className="block text-sm font-medium">Free delivery from<input className="field mt-1.5" name="free" type="number" min={0} step={1} required defaultValue={s.free_delivery_from} /></label>
      <label className="flex min-h-11 items-center gap-3"><input type="checkbox" name="listed" defaultChecked={s.listed} className="size-5 shrink-0 accent-hot" />Let Google show this shop. Turn this on once your real products are in.</label>
      <p role="status" className="min-h-6">{note}</p>
      <button className="btn btn-ink">Save</button>
    </form>
    <section className={`${panel} space-y-4`}>
      <h2 className="text-2xl">Order alerts</h2>
      <p>Everyone on the admin list gets an email when an order is paid.</p>
      <p role="status" className="min-h-6">{mail}</p>
      <button className="btn bg-blush" disabled={mail === "Sending…"} onClick={test}>Send me a test alert</button>
    </section>
    </div>
  );
}
