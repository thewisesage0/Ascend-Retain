"use client";
import Image from "next/image";
import { motion, useMotionValueEvent, useScroll, useTransform, type MotionValue } from "motion/react";
import { useRef, useState } from "react";
import { getProduct } from "@/lib/products";
import { silk, worldVars } from "./bits";

const WORDS = "Soft skin is not a finish line. It is four slow minutes that belong to you, before the day asks for anything.".split(" ");

function Word({ children, p, from, to }: { children: string; p: MotionValue<number>; from: number; to: number }) {
  const opacity = useTransform(p, [from, to], [0.14, 1]);
  return <motion.span style={{ opacity }}>{children} </motion.span>;
}

const STEPS = [
  { id: "petal-wash", title: "Wash", text: "One full minute. Small circles. Let the day slide off.", photo: "/img/laugh.jpg", alt: "Woman laughing with cleanser on her face", pos: "object-[50%_20%]" },
  { id: "dew-drop", title: "Drench", text: "Three drops on damp skin. Press, never rub.", photo: "/img/drop.jpg", alt: "Woman applying serum under her eye", pos: "object-[50%_30%]" },
  { id: "cloud-cream", title: "Cushion", text: "A little cream, warmed between your fingers.", photo: "/img/apply.jpg", alt: "Woman smoothing cream onto her cheek", pos: "object-[50%_30%]" },
  { id: "halo-mist", title: "Exhale", text: "Close your eyes. Mist twice. Stay there a second.", photo: "/img/profile.jpg", alt: "Woman resting with her eyes closed", pos: "object-[70%_25%]" },
];

export function Ritual() {
  const quote = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [i, setI] = useState(0);
  const a = useScroll({ target: quote, offset: ["start 0.85", "end 0.5"] }).scrollYProgress;
  const b = useScroll({ target: track, offset: ["start start", "end end"] }).scrollYProgress;
  useMotionValueEvent(b, "change", (v) => setI(Math.min(STEPS.length - 1, Math.max(0, Math.floor(v * STEPS.length)))));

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
              const p = getProduct(s.id)!;
              return (
                <motion.div key={s.id} aria-hidden={n !== i} className="absolute inset-0" style={worldVars(p)} initial={false}
                  animate={{ clipPath: n <= i ? "circle(150% at 50% 100%)" : "circle(0% at 50% 100%)" }} transition={{ duration: 1.3, ease: [0.6, 0, 0.15, 1] }}>
                  <div className="world" />
                  <motion.div className="absolute inset-x-0 top-0 h-[62%] overflow-hidden md:inset-y-0 md:left-auto md:h-full md:w-[56%]" animate={{ scale: n === i ? 1 : 1.18 }} transition={{ duration: 1.8, ease: silk }}>
                    <Image src={s.photo} alt={s.alt} fill sizes="(max-width: 768px) 100vw, 56vw" className={`object-cover ${s.pos} [mask-image:linear-gradient(#000_65%,transparent)] md:[mask-image:linear-gradient(90deg,transparent,#000_38%)]`} />
                  </motion.div>
                  <motion.div className="absolute bottom-[4%] right-[3%] h-[34%] w-[34%] md:bottom-[6%] md:left-[38%] md:right-auto md:h-[52%] md:w-[24%]" animate={n === i ? { y: 0, rotate: 0, opacity: 1 } : { y: 180, rotate: 16, opacity: 0 }} transition={{ duration: 1.4, ease: silk, delay: n === i ? 0.35 : 0 }}>
                    <Image src={p.image} alt="" fill sizes="30vw" className="object-contain drop-shadow-[0_34px_30px_#8a103d66]" />
                  </motion.div>
                  <div className="absolute bottom-[14%] left-6 max-w-[56%] md:bottom-auto md:left-[6%] md:top-[30%] md:max-w-[34%]">
                    <div className="overflow-hidden pb-[.16em]"><motion.h2 className="text-[clamp(2.3rem,6.4vw,6.4rem)]" animate={{ y: n === i ? 0 : "115%" }} transition={{ duration: 1.1, ease: silk, delay: 0.25 }}>{s.title}</motion.h2></div>
                    <motion.p className="mt-3 max-w-[30ch] text-lg leading-snug md:text-xl" animate={{ opacity: n === i ? 1 : 0, y: n === i ? 0 : 24 }} transition={{ duration: 0.9, delay: 0.4 }}>{s.text}</motion.p>
                  </div>
                </motion.div>
              );
            })}
            <div aria-hidden className="absolute bottom-7 left-6 flex gap-2 md:left-[6%]">
              {STEPS.map((s, n) => <i key={s.id} className={`h-1.5 rounded-full transition-all duration-700 ease-silk ${n === i ? "w-12 bg-ink" : "w-4 bg-ink/25"}`} />)}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
