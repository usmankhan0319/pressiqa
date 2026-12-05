import type { Metadata, Viewport } from "next";
import { Inter, Instrument_Serif } from "next/font/google";
import { site } from "@/lib/site";
import "./globals.css";

// Fonts are self-hosted by next/font at build time (no runtime request to Google, no layout shift).
const body = Inter({ variable: "--font-body", subsets: ["latin"], display: "swap" });
const display = Instrument_Serif({ variable: "--font-display", subsets: ["latin"], weight: "400", style: ["normal", "italic"], display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: "Leading PR Agency for Founders & Top Brands | Pressiqa", template: "%s | Pressiqa" },
  description: site.description,
  icons: { icon: "/favicon.ico" },
};

export const viewport: Viewport = {
  themeColor: "#070a12",
  colorScheme: "dark",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-US" className={`${body.variable} ${display.variable}`}>
      <body>{children}</body>
    </html>
  );
}
