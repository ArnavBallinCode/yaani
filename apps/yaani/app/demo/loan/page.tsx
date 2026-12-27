import type { Metadata } from "next";
import { Mukta } from "next/font/google";
import { Offer } from "../offer";

const font = Mukta({ subsets: ["latin"], weight: ["400", "600", "700", "800"], display: "swap" });

export const metadata: Metadata = { title: "Udaan Sample Finance", description: "Fictional demo. Not a real lender.", robots: { index: false } };

export default function LoanPage() {
  return <Offer kind="loan" font={font.className} />;
}
