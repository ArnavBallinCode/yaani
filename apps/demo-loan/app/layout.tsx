import type { Metadata } from "next";
import { Mukta } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const mukta = Mukta({ subsets: ["latin"], weight: ["400", "600", "700", "800"], display: "swap" });

export const metadata: Metadata = {
  title: "Udaan Sample Finance",
  description: "Fictional demo. Not a real lender.",
  robots: { index: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className={mukta.className}>{children}</body>
    </html>
  );
}
