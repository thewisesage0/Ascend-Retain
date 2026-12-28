"use client";
import { createContext, useContext, type ReactNode } from "react";
import type { Shop } from "@/lib/products";

const Ctx = createContext<Shop & { demo: boolean }>(null!);
/** Live products and delivery prices, loaded on the server. `demo` is true while no real money can be taken. */
export const useStore = () => useContext(Ctx);
export const Store = ({ shop, demo, children }: { shop: Shop; demo: boolean; children: ReactNode }) => <Ctx value={{ ...shop, demo }}>{children}</Ctx>;
