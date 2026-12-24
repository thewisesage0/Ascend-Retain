"use client";
import Image from "next/image";
import { AnimatePresence, motion, useInView } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { byStep, money } from "@/lib/products";
import { quote } from "@/lib/shop";
import { Drop, FadeUp, Rise, silk, worldVars } from "./bits";
import { useStore } from "./store";

const GUIDE = {
  ChatGPT: ["Open Settings, then the apps or connectors page.", "Turn on developer mode if you are asked, and create a new app.", "Paste the store link and choose no sign-in.", "Start a chat and ask for GlowbyDallah."],
  Claude: ["Open Settings, then Connectors.", "Choose to add a custom connector.", "Paste the store link and save.", "Start a chat and ask for GlowbyDallah."],
};
type App = keyof typeof GUIDE;

export function Chat() {
  const shop = useStore();
  const serum = byStep(shop, 3) ?? shop.products[0];
  const order = quote(shop, [{ id: serum.id, quantity: 1 }]);
  const budget = Math.ceil((serum.price + 1) / 5000) * 5000;
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { amount: 0.4 });
  const [n, setN] = useState(0);
  const [app, setApp] = useState<App>("ChatGPT");
  const [url, setUrl] = useState("/mcp");
  const [copied, setCopied] = useState(false);
  useEffect(() => setUrl(`${location.origin}/mcp`), []);
  useEffect(() => {
    if (!seen || n >= 6) return;
    const t = setTimeout(() => setN(n + 1), [500, 1500, 1300, 1900, 1500, 1500][n]);
    return () => clearTimeout(t);
  }, [seen, n]);

  const copy = async () => {
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    catch { getSelection()?.selectAllChildren(document.getElementById("mcp-url")!); }
  };

  return (
    <section id="ask" className="relative overflow-hidden px-4 py-28 md:px-10 md:py-44">
      <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(55%_50%_at_75%_40%,#ffb0c8,transparent),radial-gradient(45%_45%_at_15%_85%,#ffd9ec,transparent)]" />
      <div className="mx-auto grid max-w-[1360px] items-center gap-14 lg:grid-cols-[1.1fr_1fr] lg:gap-20">
        <div className="min-w-0">
          <Rise lines={["Or just ask.", <span key="2" className="text-hot">Your AI can shop here.</span>]} className="text-[clamp(1.9rem,4.5vw,4.4rem)]" />
          <FadeUp className="mt-6 max-w-[46ch] text-lg leading-relaxed text-soft">Connect GlowbyDallah to ChatGPT or Claude once. After that, say what your skin needs and get a Paystack link right in the chat.</FadeUp>

          <FadeUp className="mt-10 max-w-[560px]">
            <div role="group" aria-label="Choose your app" className="glass inline-flex rounded-full p-1.5">
              {(Object.keys(GUIDE) as App[]).map((k) => (
                <button key={k} aria-pressed={app === k} onClick={() => setApp(k)} className="relative min-h-11 rounded-full px-6 font-semibold">
                  {app === k && <motion.span layoutId="app" className="absolute inset-0 rounded-full bg-white shadow-[0_6px_20px_-8px_#b0204f66]" transition={{ duration: 0.6, ease: silk }} />}
                  <span className="relative">{k}</span>
                </button>
              ))}
            </div>
            <ol className="mt-6 list-decimal space-y-2 pl-5 marker:font-semibold marker:text-hot">{GUIDE[app].map((s) => <li key={s} className="pl-2">{s}</li>)}</ol>
            <div className="glass mt-7 flex items-center gap-3 rounded-full p-1.5 pl-6">
              <code id="mcp-url" className="min-w-0 flex-1 truncate text-sm">{url}</code>
              <button className="btn btn-ink !min-h-11" onClick={copy}>{copied ? "Copied" : "Copy link"}</button>
            </div>
            <p className="mt-4 text-sm text-soft">Menu names can change, and some plans may not allow custom apps yet.</p>
          </FadeUp>
        </div>

        <motion.div ref={ref} role="img" aria-label="Example chat: a shopper asks for a product and gets a Paystack payment link" className="mx-auto w-full max-w-[440px]" initial={{ opacity: 0, y: 90, rotate: 5 }} whileInView={{ opacity: 1, y: 0, rotate: 0 }} viewport={{ once: true, amount: 0.2 }} transition={{ duration: 1.4, ease: silk }}>
          <div className="glass flex h-[640px] flex-col rounded-[44px] p-5" aria-hidden>
            <p className="flex items-center justify-center gap-2 pb-4 text-sm font-semibold"><Drop className="size-4 text-hot" /> GlowbyDallah is connected</p>
            <div className="flex flex-1 flex-col justify-end gap-3 overflow-hidden">
              <AnimatePresence initial={false}>
                {n >= 1 && <Bubble key="a" me>My skin feels so dry. Anything under {money(budget)}?</Bubble>}
                {n === 2 && <Typing key="t1" />}
                {n >= 3 && (
                  <Bubble key="b">
                    Try {serum.name}. {serum.line}
                    <span className="mt-3 flex items-center gap-3 rounded-2xl bg-blush p-2 pr-4">
                      <span className="card !rounded-xl grid grid-cols-1 grid-rows-1 h-20 w-16 place-items-center p-1.5" style={worldVars(serum)}><Image src={serum.image} alt="" width={60} height={80} unoptimized className="h-full w-full object-contain" /></span>
                      <span><b className="block">{serum.name}</b><span className="text-sm">{money(serum.price)}</span></span>
                    </span>
                  </Bubble>
                )}
                {n >= 4 && <Bubble key="c" me>Yes, one please. Same address in Ikeja.</Bubble>}
                {n === 5 && <Typing key="t2" />}
                {n >= 6 && (
                  <Bubble key="d">
                    Done. {money(order.total)} with delivery.
                    <span className="mt-3 flex min-h-12 items-center justify-center rounded-full bg-linear-to-r from-hot to-rose px-5 font-semibold text-white">Pay with Paystack</span>
                  </Bubble>
                )}
              </AnimatePresence>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

function Bubble({ children, me }: { children: React.ReactNode; me?: boolean }) {
  return (
    <motion.div layout initial={{ opacity: 0, y: 40, scale: 0.85 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.7, ease: silk }}
      className={`max-w-[84%] rounded-[26px] px-5 py-3.5 leading-snug ${me ? "origin-bottom-right self-end rounded-br-lg bg-ink text-white" : "origin-bottom-left self-start rounded-bl-lg bg-white"}`}>{children}</motion.div>
  );
}
function Typing() {
  return (
    <motion.div layout initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, transition: { duration: 0.1 } }} className="flex origin-bottom-left gap-1.5 self-start rounded-[26px] rounded-bl-lg bg-white px-5 py-4">
      {[0, 1, 2].map((i) => <motion.i key={i} className="size-2 rounded-full bg-rose" animate={{ y: [0, -6, 0] }} transition={{ repeat: Infinity, duration: 0.9, delay: i * 0.14 }} />)}
    </motion.div>
  );
}
