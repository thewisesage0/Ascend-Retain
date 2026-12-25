import type { Metadata } from "next";
import { AccountPage } from "@/components/account-page";

export const metadata: Metadata = { title: "Your account | GlowbyDallah", robots: { index: false } };

export default function Page() {
  return <AccountPage />;
}
