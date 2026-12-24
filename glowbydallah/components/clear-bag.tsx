"use client";
import { useEffect } from "react";
import { useBag } from "./bag";

export function ClearBag() {
  const { clear } = useBag();
  // Runs after the bag has loaded from storage (parent effects run after child effects).
  useEffect(() => { const t = setTimeout(clear, 0); return () => clearTimeout(t); }, []); // eslint-disable-line
  return null;
}
