"use client";
import Image from "next/image";
import { useRef, useState } from "react";
import { money, type Product } from "@/lib/products";
import { useBag } from "./bag";
import { FadeUp, Rise, worldVars } from "./bits";
import { useStore } from "./store";

export function Shop({ hidden }: { hidden: string | null }) {
  const { products } = useStore();
  const [view, setView] = useState<Product>(products[0]);
  const dlg = useRef<HTMLDialogElement>(null);
  const { add } = useBag();
  const show = (p: Product) => { setView(p); dlg.current?.showModal(); };

  return (
    <section id="shop" className="mx-auto max-w-[1500px] px-4 pt-24 pb-28 md:px-10 md:pt-36">
      <div className="mb-12 flex flex-wrap items-end justify-between gap-6 px-1">
        <Rise lines={["The essentials.", <span key="b" className="text-hot">One quiet glow.</span>]} className="text-[clamp(2rem,5.2vw,5rem)]" />
        <FadeUp className="max-w-[34ch] text-soft">A small shelf on purpose. Each one has a single job, and they all get along.</FadeUp>
      </div>

      <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5">
        {products.map((p) => (
          <li key={p.id} className="card group flex flex-col" style={worldVars(p)}>
            <button className="flex flex-1 flex-col text-left" onClick={() => show(p)} aria-label={`See ${p.name}, ${money(p.price)}`}>
              <span className="grid w-full flex-1 place-items-center px-4 pt-8 md:pt-12">
                <span data-slot={p.id} className={`relative block ${!p.in_hero ? "aspect-square w-[96%]" : "aspect-[5/7] w-[74%] md:w-[62%]"}`}>
                  <Image src={p.image} alt="" fill unoptimized className={`shot object-contain ${hidden === p.id ? "invisible" : ""}`} />
                </span>
              </span>
              <span className="block w-full p-4 pt-6 md:p-7 md:pt-8">
                <span className="display block text-base md:text-2xl">{p.name}</span>
                <span className="mt-1 block text-sm md:text-base">{p.kind}</span>
              </span>
            </button>
            <div className="flex items-center justify-between gap-2 px-4 pb-4 md:px-7 md:pb-7">
              <span className="leading-tight"><b className="font-semibold tabular-nums">{money(p.price)}</b>{p.stock <= 5 && <span className="block text-sm">{p.stock ? `Only ${p.stock} left` : "Sold out"}</span>}</span>
              <button className="grid size-12 place-items-center rounded-full bg-white text-2xl font-light transition duration-500 ease-silk hover:rotate-90 hover:bg-ink hover:text-white disabled:pointer-events-none disabled:opacity-40" disabled={!p.stock} aria-label={`Add ${p.name} to bag`} onClick={() => add([p.id])}>+</button>
            </div>
          </li>
        ))}
      </ul>

      <dialog ref={dlg} className="modal" aria-label={view.name} data-lenis-prevent onClick={(e) => e.target === dlg.current && dlg.current?.close()}>
        <div className="grid md:grid-cols-2">
          <div className="card !rounded-none grid grid-cols-1 grid-rows-1 h-[38svh] place-items-center p-8 md:h-full md:min-h-[560px]" style={worldVars(view)}>
            <Image src={view.image} alt={`${view.name} by GlowbyDallah`} width={520} height={720} unoptimized className="h-full max-h-[460px] w-full object-contain" />
          </div>
          <div className="flex flex-col p-6 md:p-10">
            <div className="flex items-start justify-between gap-4">
              <h3 className="text-3xl md:text-4xl">{view.name}</h3>
              <button className="grid size-11 shrink-0 place-items-center rounded-full bg-blush" aria-label="Close" onClick={() => dlg.current?.close()}>✕</button>
            </div>
            <p className="mt-2 text-soft">{[view.kind, view.size].filter(Boolean).join(", ")}</p>
            <p className="mt-6 text-lg leading-relaxed">{view.about}</p>
            {view.how && <><h4 className="mt-6 font-semibold">How to use it</h4><p className="mt-1">{view.how}</p></>}
            {view.ingredients.length > 0 && <h4 className="mt-6 font-semibold">What is inside</h4>}
            <ul className="mt-2 flex flex-wrap gap-2">{view.ingredients.map((i) => <li key={i} className="rounded-full bg-blush px-4 py-2 text-sm">{i}</li>)}</ul>
            <button className="btn btn-ink mt-8 w-full md:mt-auto" disabled={!view.stock} onClick={() => add([view.id])}>{view.stock ? `Add to bag for ${money(view.price)}` : "Sold out"}</button>
          </div>
        </div>
      </dialog>
    </section>
  );
}
