import type { Metadata } from "next";
import { Admin } from "@/components/admin";
import { isDemo } from "@/lib/checkout";

export const metadata: Metadata = { title: "Petalune admin", robots: { index: false } };

export default function AdminPage() {
  return <Admin demo={isDemo()} />;
}
