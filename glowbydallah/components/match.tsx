"use client";
import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { money, type Feel, type Goal } from "@/lib/products";
import { routine } from "@/lib/shop";
import { useBag } from "./bag";
import { Rise, silk, worldVars } from "./bits";
import { useStore } from "./store";

const FEEL: [Feel, string, string][] = [
  ["dry", "Tight or flaky", "Your skin asks for water by noon."], ["oily", "Shiny by lunch", "Mostly the forehead and nose."],
  ["sensitive", "Easily upset", "New products make you nervous."], ["balanced", "Pretty calm", "No big complaints."],
];
const GOAL: [Goal, string, string][] = [
  ["glow", "More glow", "Fresh, lit from inside."], ["calm", "More calm", "Cool, quiet, comfortable."],
  ["clear", "A cleaner feel", "Less oil, less build-up."], ["soft", "Softer all over", "Face, elbows, everything."],
];
// Positions are measured on /img/face.jpg.
const ZONES = [
  { name: "Forehead", box: "left-[17%] top-[27%] w-[34%] h-[10%]", on: ["oily", "clear"] },
  { name: "Cheeks", box: "left-[42%] top-[47%] w-[25%] h-[13%]", on: ["dry", "glow", "sensitive"] },
  { name: "Lips", box: "left-[20%] top-[61%] w-[23%] h-[8.5%]", on: ["soft", "dry"] },
  { name: "Eyes", box: "left-[8%] top-[40%] w-[38%] h-[7%]", on: ["calm", "balanced"] },
];

export function Match() {
  const [feel, setFeel] = useState<Feel | null>(null);
  const [goal, setGoal] = useState<Goal | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const { add } = useBag();
  const shop = useStore();
  const step = !feel ? 0 : !goal ? 1 : 2;
  const lit = hover ?? goal ?? feel;
  const picks = feel && goal ? routine(shop, feel, goal) : [];
  const total = picks.reduce((s, r) => s + r.product.price, 0);

  return (
    <section id="match" className="px-3 md:px-5">
      <div className="relative mx-auto grid max-w-[1760px] overflow-hidden rounded-[40px] bg-linear-to-br from-[#f6cdd9] via-[#ffe3eb] to-white md:min-h-[860px] md:grid-cols-[1.05fr_1fr] md:rounded-[56px]">
        <div className="relative max-md:aspect-[4/5] max-md:overflow-hidden">
          <div className="absolute inset-x-0 top-0 aspect-[2/3] md:inset-x-auto md:left-0 md:h-full md:min-w-full">
            <Image src="/img/face.jpg" alt="Woman with calm, glowing skin" fill sizes="(max-width: 768px) 100vw, 55vw" className="object-cover [mask-image:linear-gradient(90deg,#000_72%,transparent)] max-md:[mask-image:linear-gradient(#000_70%,transparent_83%)]" />
            <i aria-hidden className="scanline absolute inset-x-[4%] h-px bg-linear-to-r from-transparent via-white to-transparent shadow-[0_0_26px_7px_#ffffff8c]" />
            {ZONES.map((z) => {
              const on = !!lit && z.on.includes(lit);
              return (
                <motion.div key={z.name} aria-hidden className={`absolute ${z.box}`} initial={{ opacity: 0, scale: 1.4 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} transition={{ duration: 1.1, ease: silk, delay: 0.4 }}>
                  <div className={`h-full w-full rounded-[14px] border transition-all duration-700 ease-silk ${on ? "border-white bg-white/25 shadow-[0_0_40px_#fff9]" : "border-white/45"}`} />
                  <span className={`absolute left-0 -top-8 rounded-full bg-white px-3 py-1 text-xs font-semibold transition-all duration-500 ease-silk ${on ? "opacity-100" : "translate-y-2 opacity-0"}`}>{z.name}</span>
                </motion.div>
              );
            })}
          </div>
        </div>

        <div className="relative flex flex-col justify-center gap-8 p-6 pb-10 md:p-14 lg:p-20">
          <Rise lines={["Tell us how", "your skin feels."]} className="text-[clamp(1.9rem,3.9vw,3.9rem)]" />
          <div className="min-h-[430px]" aria-live="polite">
            <AnimatePresence mode="wait">
              <motion.div key={step} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40, transition: { duration: 0.18 } }} transition={{ duration: 0.45, ease: silk }}>
                {step < 2 ? (
                  <>
                    <p className="mb-5 text-lg">{step === 0 ? "On a normal day, it is…" : "And you would love…"}</p>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {(step === 0 ? FEEL : GOAL).map(([id, title, text]) => (
                        <button key={id} onPointerEnter={() => setHover(id)} onPointerLeave={() => setHover(null)} onFocus={() => setHover(id)} onBlur={() => setHover(null)}
                          onClick={() => { setHover(null); if (step === 0) setFeel(id as Feel); else setGoal(id as Goal); }}
                          className="glass flex flex-col rounded-3xl p-5 text-left transition duration-500 ease-silk hover:-translate-y-1 hover:bg-white md:p-6">
                          <span className="block text-lg font-semibold">{title}</span><span className="mt-1 block text-soft">{text}</span>
                        </button>
                      ))}
                    </div>
                    {step === 1 && <button className="mt-5 min-h-11 underline underline-offset-4" onClick={() => setFeel(null)}>Go back</button>}
                  </>
                ) : (
                  <>
                    <p className="mb-5 text-lg">{picks.length ? "Your routine, in order:" : "We are restocking. Please check back soon."}</p>
                    <ol className="space-y-2.5">
                      {picks.map(({ product: p, why }, i) => (
                        <motion.li key={p.id} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 + i * 0.1, duration: 0.7, ease: silk }} className="glass flex items-center gap-4 rounded-3xl p-2.5 pr-5">
                          <span className="card !rounded-2xl grid grid-cols-1 grid-rows-1 h-20 w-16 shrink-0 place-items-center p-1.5" style={worldVars(p)}><Image src={p.image} alt="" width={60} height={80} unoptimized className="h-full w-full object-contain" /></span>
                          <span className="flex-1"><b className="block">{p.name}</b><span className="text-sm text-soft">{why}</span></span>
                          <span className="tabular-nums max-sm:hidden">{money(p.price)}</span>
                        </motion.li>
                      ))}
                    </ol>
                    <div className="mt-6 flex flex-wrap items-center gap-4">
                      <button className="btn btn-ink" disabled={!picks.length} onClick={() => add(picks.map((r) => r.product.id))}>Add all for {money(total)}</button>
                      <button className="min-h-11 underline underline-offset-4" onClick={() => { setFeel(null); setGoal(null); }}>Start again</button>
                    </div>
                  </>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
          <p className="text-sm text-soft">A quick guide to help you shop. It does not scan or diagnose your skin.</p>
        </div>
      </div>
    </section>
  );
}
