import type { Metadata } from "next";
import { Mukta } from "next/font/google";
import { preview } from "@/lib/discovery";
import { Offer } from "../offer";

const font = Mukta({ subsets: ["latin"], weight: ["400", "600", "700", "800"], display: "swap" });

export const metadata: Metadata = {
  title: "Udaan Sample Finance", description: "Fictional demo. Not a real lender.", robots: { index: false },
  openGraph: { ...preview, title: "Can you unlock Agree? Try Yaani on a made-up loan", description: "The button stays locked until you show that you understood the fee. Speak or type, in 11 languages. Not a real lender." },
};

export default function LoanPage() {
  return <Offer kind="loan" font={font.className} />;
}
