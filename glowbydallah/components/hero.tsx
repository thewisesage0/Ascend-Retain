"use client";
import Image from "next/image";
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { heroProducts, money, type Product } from "@/lib/products";
import { useBag } from "./bag";
import { silk, worldVars } from "./bits";
import { useStore } from "./store";

const DECOR = [
  ["petal1", "drops1", "petal3"], ["pearls", "petal2", "drops2"], ["petal3", "pearls", "petal1"],
  ["drops1", "petal1", "pearls"], ["petal2", "drops2", "petal3"],
];
const SPOTS = ["left-[4%] top-[17%] w-[min(24vw,300px)]", "right-[5%] top-[13%] w-[min(26vw,330px)]", "right-[17%] bottom-[20%] w-[min(17vw,190px)] max-md:hidden"];

export function Hero({ active, setActive, still }: { active: number; setActive: (n: number) => void; still: boolean }) {
  const shop = useStore();
  const heroes = heroProducts(shop);
  const p = heroes[active];
  const { add } = useBag();
  const [paused, setPaused] = useState(false);
  const [prev, setPrev] = useState<Product>(p);
  const touch = useRef(0);
  const [first, setFirst] = useState(true);

  useEffect(() => { if (matchMedia("(prefers-reduced-motion: reduce)").matches) setPaused(true); }, []);
  useEffect(() => {
    if (paused || still || heroes.length < 2) return;
    const t = setTimeout(() => setActive((active + 1) % heroes.length), 6500);
    return () => clearTimeout(t);
  }, [active, paused, still, setActive, heroes.length]);
  useEffect(() => { if (active) setFirst(false); }, [active]);
  // The old colour stays underneath until the new one has bloomed over it.
  useEffect(() => { const t = setTimeout(() => setPrev(p), 1200); return () => clearTimeout(t); }, [p]);

  const mx = useSpring(useMotionValue(0), { stiffness: 50, damping: 18 });
  const my = useSpring(useMotionValue(0), { stiffness: 50, damping: 18 });

  return (
    <section
      aria-label="Our essentials"
      className="relative h-svh min-h-[640px] overflow-hidden"
      onPointerMove={(e) => { if (e.pointerType === "mouse") { mx.set(e.clientX / innerWidth - 0.5); my.set(e.clientY / innerHeight - 0.5); } }}
      onTouchStart={(e) => { touch.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => {
        const d = e.changedTouches[0].clientX - touch.current;
        if (Math.abs(d) > 60) setActive((active + (d < 0 ? 1 : heroes.length - 1)) % heroes.length);
      }}
    >
      <div className="world" style={worldVars(prev)} />
      {prev !== p && <div key={`bloom-${p.id}`} aria-hidden className="bloom" style={worldVars(p)} />}
      {!first && <div key={p.id} className="world world-in" style={worldVars(p)} />}

      {/* A crescent of light that travels around the bottle as the products change */}
      <div aria-hidden className="moon-spot"><motion.i className="moon" initial={{ rotate: -70, opacity: 0 }} animate={{ rotate: active * 72, opacity: 1 }} transition={{ duration: 1.8, ease: silk }} /></div>

      {/* Ghost word. Letters fade one by one, because fading them as a group is slow to draw. */}
      <div aria-hidden className="absolute inset-x-0 top-[43%] flex -translate-y-1/2 justify-center max-md:top-[25%]">
        <AnimatePresence mode="popLayout">
          <motion.span key={p.id} className="flex whitespace-nowrap">
            {[...p.word].map((c, i) => (
              <motion.span key={i} className="ghost -mx-[.06em]" style={{ willChange: "transform, opacity" }} initial={{ y: "42%", opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.3 } }} transition={{ duration: 1.3, ease: silk, delay: 0.3 + i * 0.06 }}>{c}</motion.span>
            ))}
          </motion.span>
        </AnimatePresence>
      </div>

      {/* Petals, drops and pearls */}
      <AnimatePresence>
        <motion.div key={p.id} aria-hidden className="absolute inset-0">
          {DECOR[active % DECOR.length].map((d, i) => <Decor key={d} name={d} spot={SPOTS[i]} i={i} mx={mx} my={my} still={still} />)}
        </motion.div>
      </AnimatePresence>

      {/* Copy */}
      <div className="absolute inset-x-0 bottom-0 z-30 px-5 pb-5 md:px-10 md:pb-8">
        <div className="mx-auto grid max-w-[1500px] items-end gap-4 md:grid-cols-[1fr_auto_1fr] md:gap-6">
          <div className="max-w-[420px]">
            <h1 className="sr-only">Petalune skincare</h1>
            {shop.demo && <p className="mb-2 inline-block rounded-full bg-white/55 px-3 py-1 text-xs font-semibold">Concept store</p>}
            <AnimatePresence mode="wait">
              <motion.div key={p.id} initial="off" animate="on" exit={{ opacity: 0, y: -14, transition: { duration: 0.25 } }} transition={{ staggerChildren: 0.09, delayChildren: 0.25 }}>
                <span className="block overflow-hidden pb-2">
                  <motion.span className="display block text-[clamp(1.6rem,2.9vw,2.9rem)]" variants={{ off: { y: "105%" }, on: { y: 0 } }} transition={{ duration: 1, ease: silk }}>{p.line}</motion.span>
                </span>
                <motion.p className="mt-1 max-w-[36ch] leading-snug max-md:hidden" variants={{ off: { opacity: 0, y: 16 }, on: { opacity: 1, y: 0 } }} transition={{ duration: 0.8 }}>{p.about}</motion.p>
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="glass flex items-center gap-1 justify-self-center max-[340px]:gap-0 rounded-full p-1.5 max-md:order-last" role="group" aria-label="Choose a product">
            {heroes.map((x, i) => (
              <button key={x.id} aria-label={`Show ${x.name}`} aria-pressed={i === active} onClick={() => setActive(i)}
                className={`relative grid size-12 place-items-center overflow-hidden max-[420px]:size-10 rounded-full transition-all duration-700 ease-silk ${i === active ? "w-20 bg-white max-[420px]:w-16" : "hover:bg-white/60"}`}>
                <Image src={x.image} alt="" width={40} height={40} unoptimized className="h-9 w-9 object-contain" />
                {i === active && !paused && !still && <i key={active} className="dock-bar absolute inset-x-0 bottom-0 h-[3px] bg-hot" />}
              </button>
            ))}
            <button className="grid size-12 place-items-center rounded-full hover:bg-white/60 max-[420px]:size-10" aria-label={paused ? "Play slideshow" : "Pause slideshow"} onClick={() => setPaused(!paused)}>
              <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden>{paused ? <path d="M7 4v16l13-8z" /> : <path d="M6 4h4v16H6zM14 4h4v16h-4z" />}</svg>
            </button>
          </div>

          <div className="flex items-center justify-end gap-5 max-md:justify-between">
            <p className="text-right leading-tight max-md:text-left"><b className="block text-lg">{p.name}</b><span>{money(p.price)}</span></p>
            <button className="btn btn-ink" disabled={!p.stock} onClick={() => add([p.id])}>{p.stock ? "Add to bag" : "Sold out"}</button>
          </div>
        </div>
      </div>
    </section>
  );
}

type MV = ReturnType<typeof useSpring>;
function Decor({ name, spot, i, mx, my, still }: { name: string; spot: string; i: number; mx: MV; my: MV; still: boolean }) {
  const depth = [70, -50, 130][i];
  const x = useTransform(mx, (v: number) => v * depth);
  const y = useTransform(my, (v: number) => v * depth);
  return (
    <motion.div className={`absolute ${spot}`} style={{ x, y, scale: name.startsWith("petal") ? 0.62 : 0.9 }}>
      <motion.div initial={{ opacity: 0, scale: 0.4, y: 160, rotate: 50 }} animate={{ opacity: 1, scale: 1, y: 0, rotate: 0 }} exit={{ opacity: 0, x: -90, transition: { duration: 0.35 } }} transition={{ duration: 1.7, ease: silk, delay: 0.35 + i * 0.12 }}>
        <Image src={`/img/${name}.webp`} alt="" width={500} height={500} unoptimized loading="eager" className="float h-auto w-full" style={{ animationDelay: `${-i * 3}s`, animationPlayState: still ? "paused" : "running" }} />
      </motion.div>
    </motion.div>
  );
}
