import type { Metadata } from "next";
import { Archivo } from "next/font/google";
import { Offer } from "../offer";

const font = Archivo({ subsets: ["latin"], axes: ["wdth"], display: "swap" });

export const metadata: Metadata = { title: "Dumroo Sample Fitness", description: "Fictional demo. Not a real gym.", robots: { index: false } };

export default function GymPage() {
  return <Offer kind="gym" font={font.className} />;
}
