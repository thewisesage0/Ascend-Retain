import type { Metadata, Viewport } from "next";
import { Instrument_Sans, Unbounded } from "next/font/google";
import { Bag } from "@/components/bag";
import { siteUrl } from "@/lib/checkout";
import "./globals.css";

const display = Unbounded({ subsets: ["latin"], variable: "--font-unbounded", weight: ["300", "400"] });
const sans = Instrument_Sans({ subsets: ["latin"], variable: "--font-instrument" });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: "GlowbyDallah | Soft, glowing skin",
  description: "Five gentle skincare essentials. Shop on the site, or just ask ChatGPT or Claude.",
  // Demo products and prices: keep out of Google until the real range is in lib/products.ts.
  robots: { index: false },
  openGraph: { title: "GlowbyDallah", description: "Five gentle essentials. One quiet glow.", images: ["/img/og.jpg"] },
};
export const viewport: Viewport = { themeColor: "#ffd3e0" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable}`}>
      <body><Bag>{children}</Bag></body>
    </html>
  );
}
