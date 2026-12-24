"use client";
import { createContext, useContext, type ReactNode } from "react";
import type { Shop } from "@/lib/products";

const Ctx = createContext<Shop>(null!);
/** Live products and delivery prices, loaded on the server. */
export const useStore = () => useContext(Ctx);
export const Store = ({ shop, children }: { shop: Shop; children: ReactNode }) => <Ctx value={shop}>{children}</Ctx>;
