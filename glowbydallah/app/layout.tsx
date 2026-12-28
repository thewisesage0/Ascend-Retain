import type { Metadata, Viewport } from "next";
import { Instrument_Sans, Unbounded } from "next/font/google";
import { Bag } from "@/components/bag";
import { Account } from "@/components/account";
import { Store } from "@/components/store";
import { isDemo, siteUrl } from "@/lib/checkout";
import { loadShop } from "@/lib/db";
import "./globals.css";

const display = Unbounded({ subsets: ["latin"], variable: "--font-unbounded", weight: ["300", "400"] });
const sans = Instrument_Sans({ subsets: ["latin"], variable: "--font-instrument" });

export const generateMetadata = async (): Promise<Metadata> => ({
  metadataBase: new URL(siteUrl()),
  title: "Petalune | Skin that glows after dark",
  description: "Five gentle essentials for soft, moonlit skin. Shop on the site, or just ask ChatGPT or Claude.",
  // Switched on from the admin page once the real products are in.
  robots: { index: (await loadShop()).settings.listed },
  openGraph: { title: "Petalune", description: "Skin that glows after dark.", images: ["/img/og.jpg"] },
});
export const viewport: Viewport = { themeColor: "#ffd3e0" };

export default async function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable}`}>
      <body><Store shop={await loadShop()} demo={isDemo()}><Account><Bag>{children}</Bag></Account></Store></body>
    </html>
  );
}
