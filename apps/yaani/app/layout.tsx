import type { Metadata, Viewport } from "next";
import { Anek_Devanagari, Anek_Latin } from "next/font/google";
import type { ReactNode } from "react";
import { origin, preview } from "@/lib/discovery";
import "./globals.css";

// One family drawn for both scripts, so a Hindi line and an English line look like the same voice.
const latin = Anek_Latin({ subsets: ["latin"], variable: "--latin", display: "swap" });
const devanagari = Anek_Devanagari({ subsets: ["devanagari"], variable: "--devanagari", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(origin),
  title: "Yaani: the Agree button that opens only when you understand",
  description: "Yaani explains the terms that cost you money, aloud and in your language, then checks you understood before you agree.",
  openGraph: preview,
};
export const viewport: Viewport = { themeColor: "#ffffff" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${latin.variable} ${devanagari.variable}`}>
      <body>{children}</body>
    </html>
  );
}
