"use client";
import { motion } from "motion/react";
import type { CSSProperties, ReactNode } from "react";
import type { Product } from "@/lib/products";

export const silk = [0.22, 1, 0.36, 1] as const;
export const worldVars = (p: Pick<Product, "world">) => ({ "--w1": p.world[0], "--w2": p.world[1], "--w3": p.world[2] }) as CSSProperties;

export function Drop({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden fill="currentColor">
      <path d="M12 2c5 6 8 9.5 8 13.5a8 8 0 0 1-16 0C4 11.5 7 8 12 2Z" />
    </svg>
  );
}

/** Heading whose lines rise out of a mask. */
export function Rise({ lines, as = "h2", className = "" }: { lines: ReactNode[]; as?: "h1" | "h2"; className?: string }) {
  const Tag = as;
  return (
    <Tag className={className}>
      <motion.span className="block" initial="off" whileInView="on" viewport={{ once: true, amount: 0.5 }} transition={{ staggerChildren: 0.1 }}>
        {lines.map((l, i) => (
          <span key={i} className="block overflow-hidden pb-[.14em] -mb-[.14em]">
            <motion.span className="block" variants={{ off: { y: "110%", rotate: 3 }, on: { y: 0, rotate: 0 } }} transition={{ duration: 1.1, ease: silk }}>{l}</motion.span>
          </span>
        ))}
      </motion.span>
    </Tag>
  );
}

export function FadeUp({ children, className = "", delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  return (
    <motion.div className={className} initial={{ opacity: 0, y: 36 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.2 }} transition={{ duration: 1, ease: silk, delay }}>
      {children}
    </motion.div>
  );
}
