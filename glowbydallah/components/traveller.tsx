"use client";
import Image from "next/image";
import { motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { heroProducts } from "@/lib/products";
import { silk } from "./bits";
import { useStore } from "./store";

type Box = { x: number; y: number; w: number };
type Path = { a: Box; b: Box; end: number; max: number };
const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const at = ({ a, b }: Path, progress: number) => {
  const k = ease(Math.min(1, Math.max(0, progress)));
  const s = 1 + (b.w / a.w - 1) * k;
  const half = a.w / 2, tall = (a.w * 7) / 10;
  // Position, then size from the top left, then a small tilt around the bottle's middle.
  return `translate(${a.x + (b.x - a.x) * k}px, ${a.y + (b.y - a.y) * k}px) scale(${s}) translate(${half}px, ${tall}px) rotate(${Math.sin(k * Math.PI) * -14}deg) translate(${-half}px, ${-tall}px)`;
};

/** The hero bottle. As you scroll it falls out of the hero and lands in its own shop card. */
export function Traveller({ active, onLanded, onLeave }: { active: number; onLanded: (v: boolean) => void; onLeave: (v: boolean) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [path, setPath] = useState<Path | null>(null);
  const heroes = heroProducts(useStore());
  const id = heroes[active].id;

  const measure = useCallback(() => {
    const slot = document.querySelector(`[data-slot="${id}"]`);
    const hero = document.querySelector<HTMLElement>("#top > section");
    if (!slot || !hero) return;
    const r = slot.getBoundingClientRect();
    const width = document.documentElement.clientWidth;
    const phone = width < 768;
    const vh = hero.offsetHeight; // Stays the same when a phone hides its address bar.
    const h = phone ? Math.min(vh * 0.47, width * 0.98) : Math.min(vh * 0.66, width * 0.5);
    const w = (h * 5) / 7;
    const b = { x: Math.round(r.left), y: Math.round(r.top + scrollY), w: Math.round(r.width) };
    const next: Path = {
      a: { x: (width - w) / 2, y: phone ? vh * 0.135 : vh * 0.125, w }, b,
      end: Math.max(200, b.y + (b.w * 7) / 10 - vh * 0.55),
      max: document.documentElement.scrollHeight - innerHeight,
    };
    setPath((old) => (JSON.stringify(old) === JSON.stringify(next) ? old : next));
  }, [id]);

  useEffect(() => {
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(document.body);
    addEventListener("resize", measure);
    return () => { ro.disconnect(); removeEventListener("resize", measure); };
  }, [measure]);

  useEffect(() => {
    const el = box.current;
    if (!path || !el) return;
    let landed: boolean | null = null, away: boolean | null = null;
    const native = "ScrollTimeline" in window;
    let run: Animation | undefined;
    if (native) {
      // The browser moves the bottle with the page itself, so it cannot fall behind a fast swipe.
      const stop = Math.min(1, path.end / path.max), steps = 24;
      const frames: Keyframe[] = Array.from({ length: steps + 1 }, (_, i) => ({ transform: at(path, i / steps), offset: (i / steps) * stop }));
      if (stop < 1) frames.push({ transform: at(path, 1), offset: 1 });
      const Timeline = (window as unknown as { ScrollTimeline: new (o: object) => AnimationTimeline }).ScrollTimeline;
      run = el.animate(frames, { fill: "both", timeline: new Timeline({ source: document.documentElement, axis: "block" }) });
    }
    const onScroll = () => {
      const v = scrollY, l = v >= path.end, w = v > 60;
      if (!native) el.style.transform = at(path, v / path.end);
      if (l !== landed) { landed = l; el.style.visibility = l ? "hidden" : "visible"; onLanded(l); }
      if (w !== away) { away = w; onLeave(w); }
    };
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    return () => { run?.cancel(); removeEventListener("scroll", onScroll); };
  }, [path, onLanded, onLeave]);

  return (
    <div ref={box} aria-hidden className="pointer-events-none absolute left-0 top-0 z-20 origin-top-left will-change-transform" style={{ width: path?.a.w ?? 0, aspectRatio: "5 / 7", visibility: "hidden" }}>
      {/* They all stay loaded and ready, so changing slides never waits for a picture. */}
      {heroes.map((p, i) => (
        <motion.div key={p.id} className="absolute inset-0" style={{ willChange: "transform, opacity" }} initial={i === 0 ? { x: "0%", y: "12%", scale: 0.86, opacity: 0 } : { x: "85%", opacity: 0 }}
          animate={i === active
            ? { x: i === 0 && !path ? "0%" : ["85%", "0%"], y: ["12%", "0%"], rotate: [20, 0], scale: [0.8, 1], opacity: 1, transition: { duration: 1, ease: silk, delay: 0.12, opacity: { duration: 0.35, delay: 0.12 } } }
            : { x: "-85%", rotate: -18, scale: 0.86, opacity: 0, transition: { duration: 0.45, ease: [0.5, 0, 0.9, 0.6] } }}>
          <i className="floor-shadow" />
          <Image src={p.image} alt="" fill unoptimized loading="eager" fetchPriority={i === 0 ? "high" : "low"} className="object-contain" />
        </motion.div>
      ))}
    </div>
  );
}
