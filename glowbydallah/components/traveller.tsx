"use client";
import Image from "next/image";
import { AnimatePresence, motion, useScroll, useTransform } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Product } from "@/lib/products";
import { silk } from "./bits";

type Box = { x: number; y: number; w: number };
const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

/** The hero bottle. As you scroll it falls out of the hero and lands in its own shop card. */
export function Traveller({ product, onLanded, onLeave }: { product: Product; onLanded: (v: boolean) => void; onLeave: (v: boolean) => void }) {
  const [path, setPath] = useState<{ a: Box; b: Box; end: number } | null>(null);
  const [landed, setLanded] = useState(false);
  const state = useRef({ landed: false, away: false });
  const { scrollY } = useScroll();

  const measure = useCallback(() => {
    const slot = document.querySelector(`[data-slot="${product.id}"]`);
    if (!slot) return;
    const r = slot.getBoundingClientRect();
    const b = { x: r.left, y: r.top + scrollY.get(), w: r.width };
    const phone = innerWidth < 768;
    const vh = Math.max(innerHeight, 640);
    // Both boxes are 5:7, so one scale value lines them up exactly.
    const h = phone ? Math.min(vh * 0.47, innerWidth * 0.98) : Math.min(vh * 0.66, innerWidth * 0.5);
    const w = (h * 5) / 7;
    const a = { x: (document.documentElement.clientWidth - w) / 2, y: phone ? vh * 0.135 : vh * 0.125, w };
    setPath({ a, b, end: Math.max(200, b.y + r.height / 2 - innerHeight * 0.55) });
  }, [product.id, scrollY]);

  useEffect(() => {
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(document.body);
    addEventListener("resize", measure);
    return () => { ro.disconnect(); removeEventListener("resize", measure); };
  }, [measure]);

  useEffect(() => {
    const check = (v: number) => {
      const l = !!path && v >= path.end, w = v > innerHeight * 0.08;
      if (l !== state.current.landed) { state.current.landed = l; setLanded(l); onLanded(l); }
      if (w !== state.current.away) { state.current.away = w; onLeave(w); }
    };
    check(scrollY.get());
    return scrollY.on("change", check);
  }, [path, scrollY, onLanded, onLeave]);

  const t = useTransform(scrollY, (v) => (path ? ease(Math.min(1, Math.max(0, v / path.end))) : 0));
  const x = useTransform(t, (k) => (path ? path.a.x + (path.b.x - path.a.x) * k : 0));
  const y = useTransform(t, (k) => (path ? path.a.y + (path.b.y - path.a.y) * k : 0));
  const scale = useTransform(t, (k) => (path ? 1 + (path.b.w / path.a.w - 1) * k : 1));
  const rotate = useTransform(t, (k) => Math.sin(k * Math.PI) * -14);

  if (!path) return null;
  return (
    <motion.div aria-hidden className="pointer-events-none absolute left-0 top-0 z-20 origin-top-left" style={{ x, y, scale, width: path.a.w, aspectRatio: "5 / 7", visibility: landed ? "hidden" : "visible" }}>
      <motion.div className="relative h-full w-full" style={{ rotate }}>
        <AnimatePresence>
          <motion.div key={product.id} className="absolute inset-0"
            initial={{ x: "85%", y: "12%", rotate: 22, scale: 0.8, opacity: 0, filter: "blur(22px)" }}
            animate={{ x: 0, y: 0, rotate: 0, scale: 1, opacity: 1, filter: "blur(0px)" }}
            exit={{ x: "-95%", rotate: -20, scale: 0.86, opacity: 0, filter: "blur(22px)", transition: { duration: 0.65, ease: [0.6, 0, 0.9, 0.5] } }}
            transition={{ duration: 1.25, ease: silk, delay: 0.18 }}>
            <Image src={product.image} alt="" fill preload sizes="(max-width: 768px) 80vw, 45vw" className="object-contain drop-shadow-[0_40px_34px_#a3164b52]" />
          </motion.div>
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
}
