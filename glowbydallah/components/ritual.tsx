"use client";
import Image from "next/image";
import { AnimatePresence, motion, useMotionValueEvent, useScroll, useTransform, type MotionValue } from "motion/react";
import { useRef, useState } from "react";
import { byStep } from "@/lib/products";
import { Drop, silk, worldVars } from "./bits";
import { useStore } from "./store";

const WORDS = "Soft skin is not a finish line. It is four slow minutes that belong to you, before the day asks for anything.".split(" ");

function Word({ children, p, from, to }: { children: string; p: MotionValue<number>; from: number; to: number }) {
  const opacity = useTransform(p, [from, to], [0.14, 1]);
  return <motion.span style={{ opacity }}>{children} </motion.span>;
}

// Each id is a routine_step, so the bottle shown is whichever product fills that step.
const STEPS = [
  { id: 1, title: "Wash", text: "One full minute. Small circles. Let the day slide off.", photo: "/img/laugh.jpg", alt: "Woman laughing with cleanser on her face", pos: "object-[50%_20%]" },
  { id: 3, title: "Drench", text: "Three drops on damp skin. Press, never rub.", photo: "/img/drop.jpg", alt: "Woman applying serum under her eye", pos: "object-[50%_30%]" },
  { id: 4, title: "Cushion", text: "A little cream, warmed between your fingers.", photo: "/img/apply.jpg", alt: "Woman smoothing cream onto her cheek", pos: "object-[50%_30%]" },
  { id: 2, title: "Exhale", text: "Close your eyes. Mist twice. Stay there a second.", photo: "/img/profile.jpg", alt: "Woman resting with her eyes closed", pos: "object-[70%_25%]" },
];

const PINK = ["#fff0f5", "#ffb9ce", "#ff7ea4"];

export function Ritual() {
  const shop = useStore();
  const quote = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [i, setI] = useState(0);
  const a = useScroll({ target: quote, offset: ["start 0.85", "end 0.5"] }).scrollYProgress;
  const b = useScroll({ target: track, offset: ["start start", "end end"] }).scrollYProgress;
  useMotionValueEvent(b, "change", (v) => setI(Math.min(STEPS.length - 1, Math.max(0, Math.floor(v * STEPS.length)))));

  // Tapping the cue goes to the middle of the next step, or on to the next section after the last one.
  const next = () => {
    const el = track.current!;
    const top = el.getBoundingClientRect().top + scrollY;
    const to = i < STEPS.length - 1 ? ((i + 1.5) / STEPS.length) * (el.offsetHeight - innerHeight) : el.offsetHeight;
    scrollTo({ top: top + to, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  return (
    <section id="ritual">
      <div ref={quote} className="mx-auto max-w-[1300px] px-5 py-32 md:px-10 md:py-52">
        <p className="display text-[clamp(1.7rem,4.4vw,4.3rem)] !leading-[1.2]">
          {WORDS.map((w, n) => <Word key={n} p={a} from={n / WORDS.length} to={(n + 3) / (WORDS.length + 2)}>{w}</Word>)}
        </p>
      </div>

      <div ref={track} className="relative h-[420svh]">
        <div className="sticky top-0 h-svh overflow-hidden p-3 md:p-5">
          <div className="relative h-full overflow-hidden rounded-[40px] md:rounded-[56px]">
            {STEPS.map((s, n) => {
              const p = byStep(shop, s.id);
              return (
                <motion.div key={s.id} aria-hidden={n !== i} className="ritual-panel absolute inset-0 overflow-hidden rounded-[40px] md:rounded-[56px]" style={{ ...worldVars(p ?? { world: PINK }), willChange: "transform", visibility: Math.abs(n - i) < 2 ? "visible" : "hidden" }} initial={false}
                  animate={{ y: n <= i ? "0%" : "102%" }} transition={{ duration: 1, ease: silk }}>
                  <div className="ritual-photo absolute inset-x-0 top-0 h-[62%] md:inset-y-0 md:left-auto md:h-full md:w-[56%]">
                    <Image src={s.photo} alt={s.alt} fill sizes="(max-width: 768px) 100vw, 56vw" className={`object-cover ${s.pos}`} />
                  </div>
                  <motion.div className="absolute bottom-[4%] right-[3%] h-[34%] w-[34%] md:bottom-[6%] md:left-[38%] md:right-auto md:h-[52%] md:w-[24%]" animate={n === i ? { y: 0, rotate: 0, opacity: 1 } : { y: 180, rotate: 16, opacity: 0 }} transition={{ duration: 1.4, ease: silk, delay: n === i ? 0.35 : 0 }}>
                    {p && <><i aria-hidden className="floor-shadow" /><Image src={p.image} alt="" fill unoptimized className="object-contain object-bottom" /></>}
                  </motion.div>
                  <div className="absolute bottom-[19%] left-6 max-w-[56%] md:bottom-auto md:left-[6%] md:top-[30%] md:max-w-[34%]">
                    <div className="overflow-hidden pb-[.16em]"><motion.h2 className="text-[clamp(2.3rem,6.4vw,6.4rem)]" animate={{ y: n === i ? 0 : "115%" }} transition={{ duration: 1.1, ease: silk, delay: 0.25 }}>{s.title}</motion.h2></div>
                    <motion.p className="mt-3 max-w-[30ch] text-lg leading-snug md:text-xl" animate={{ opacity: n === i ? 1 : 0, y: n === i ? 0 : 24 }} transition={{ duration: 0.9, delay: 0.4 }}>{s.text}</motion.p>
                  </div>
                </motion.div>
              );
            })}
            <div className="absolute bottom-5 left-5 flex flex-col items-start gap-3.5 md:bottom-9 md:left-[6%]">
              <div aria-hidden className="flex gap-2 pl-1">
                {STEPS.map((s, n) => <i key={s.id} className={`h-1.5 rounded-full transition-all duration-700 ease-silk ${n === i ? "w-12 bg-ink" : "w-4 bg-ink/25"}`} />)}
              </div>
              <button onClick={next} className="glass flex min-h-12 items-center gap-2.5 rounded-full py-1.5 pl-2 pr-5 text-left font-semibold transition-transform duration-500 ease-silk active:scale-95">
                <span aria-hidden className="drip relative block h-9 w-6 overflow-hidden rounded-full bg-petal"><Drop className="absolute left-1/2 top-0 -ml-[7px] size-3.5 text-hot" /></span>
                <span className="grid overflow-hidden">
                  <AnimatePresence initial={false}>
                    <motion.span key={i} className="whitespace-nowrap [grid-area:1/1]" initial={{ y: "110%" }} animate={{ y: 0 }} exit={{ y: "-110%" }} transition={{ duration: 0.6, ease: silk }}>
                      {STEPS[i + 1] ? `Scroll to ${STEPS[i + 1].title.toLowerCase()}` : "Keep scrolling"}
                    </motion.span>
                  </AnimatePresence>
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
