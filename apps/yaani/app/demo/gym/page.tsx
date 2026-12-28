import type { Metadata } from "next";
import { Archivo } from "next/font/google";
import { preview } from "@/lib/discovery";
import { Offer } from "../offer";

const font = Archivo({ subsets: ["latin"], axes: ["wdth"], display: "swap" });

export const metadata: Metadata = {
  title: "Dumroo Sample Fitness", description: "Fictional demo. Not a real gym.", robots: { index: false },
  openGraph: { ...preview, title: "Can you unlock Join? Try Yaani on a made-up gym membership", description: "What does leaving early cost? The button stays locked until you know. Not a real gym." },
};

export default function GymPage() {
  return <Offer kind="gym" font={font.className} />;
}
