"use client";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { motion, useScroll, useTransform } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { heroProducts, money } from "@/lib/products";
import { useBag } from "./bag";
import { Drop } from "./bits";
import { Chat } from "./chat";
import { Hero } from "./hero";
import { Match } from "./match";
import { Ritual } from "./ritual";
import { Shop } from "./shop";
import { useStore } from "./store";
import { Traveller } from "./traveller";

const LINKS = [["Shop", "#shop"], ["Skin match", "#match"], ["Ritual", "#ritual"], ["Ask AI", "#ask"]];

export function Home({ demo }: { demo: boolean }) {
  const [active, setActive] = useState(0);
  const [landed, setLanded] = useState(false);
  const [away, setAway] = useState(false);
  const { count, open } = useBag();
  const heroes = heroProducts(useStore());

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({ autoRaf: true, lerp: 0.16, anchors: { offset: -70 } });
    // Hold the page still while a dialog is open.
    const mo = new MutationObserver(() => (document.querySelector("dialog[open]") ? lenis.stop() : lenis.start()));
    document.querySelectorAll("dialog").forEach((d) => mo.observe(d, { attributes: true, attributeFilter: ["open"] }));
    return () => { mo.disconnect(); lenis.destroy(); };
  }, []);

  if (!heroes.length) return <main className="grid min-h-svh place-content-center bg-petal p-6 text-center"><h1 className="text-3xl">glowbydallah</h1><p className="mt-4 text-lg">The shelf is being filled. Come back soon.</p></main>;

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50 px-4 pt-4 md:px-8 md:pt-5">
        <div className="mx-auto flex max-w-[1500px] items-center justify-between">
          <a href="#top" className="glass display flex min-h-12 items-center gap-2 rounded-full px-4 !font-normal max-[359px]:px-3 max-[359px]:text-sm md:px-5"><Drop className="size-4 text-hot" />glowbydallah</a>
          <nav aria-label="Main" className="glass hidden rounded-full p-1 lg:flex">
            {LINKS.map(([t, h]) => <a key={h} href={h} className="flex min-h-10 items-center rounded-full px-5 font-medium transition duration-500 hover:bg-white">{t}</a>)}
          </nav>
          <div className="flex items-center gap-2">
            <a href="/account" className="glass grid size-12 place-items-center rounded-full" aria-label="Your account">
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden><circle cx="12" cy="8" r="4" /><path d="M4.5 20c.9-3.6 3.9-5.5 7.5-5.5s6.6 1.9 7.5 5.5" /></svg>
            </a>
            <button onClick={open} className="glass flex min-h-12 items-center gap-2.5 rounded-full pl-4 pr-2 md:pl-5 font-medium" aria-label={`Open bag, ${count} items`}>
              <span className="max-[359px]:hidden">Bag</span> <motion.span key={count} initial={{ scale: 1.6 }} animate={{ scale: 1 }} className="grid h-8 min-w-8 place-items-center rounded-full bg-ink px-2 text-sm text-white tabular-nums">{count}</motion.span>
            </button>
          </div>
        </div>
      </header>
      <main id="top" className="relative">
        <Hero active={active} setActive={setActive} still={away} />
        <Traveller active={active} onLanded={setLanded} onLeave={setAway} />
        <Shop hidden={landed ? null : heroes[active].id} />
        <Match />
        <Ritual />
        <Chat />
      </main>
      <Footer demo={demo} />
    </>
  );
}

function Footer({ demo }: { demo: boolean }) {
  const ref = useRef<HTMLElement>(null);
  const { settings } = useStore();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end end"] });
  const y = useTransform(scrollYProgress, [0, 1], ["70%", "0%"]);
  return (
    <footer ref={ref} className="relative overflow-hidden rounded-t-[40px] bg-[linear-gradient(170deg,#ffc4d6,#ff86aa_45%,#e93c74)] px-5 pt-20 md:rounded-t-[56px] md:px-10 md:pt-28">
      <div className="mx-auto grid max-w-[1500px] gap-12 md:grid-cols-[1.6fr_1fr_1fr]">
        <p className="display max-w-[14ch] text-[clamp(1.8rem,3.6vw,3.4rem)]">Go easy on your skin. It is the only one.</p>
        <nav aria-label="Footer"><ul className="space-y-1">{LINKS.map(([t, h]) => <li key={h}><a href={h} className="inline-flex min-h-10 items-center text-lg underline-offset-4 hover:underline">{t}</a></li>)}</ul></nav>
        <div className="space-y-3 leading-relaxed">
          <p>Delivery is {money(settings.delivery_fee)}, and free from {money(settings.free_delivery_from)}.</p>
          <p>Payments go through Paystack.</p>
          {demo && <p className="inline-block rounded-2xl bg-white/60 px-4 py-2 text-sm">Test mode. Orders are not real yet, and no money is taken.</p>}
        </div>
      </div>
      <motion.p aria-hidden style={{ y }} className="wordmark mt-16 -mb-[.16em] text-center">glowbydallah</motion.p>
    </footer>
  );
}
