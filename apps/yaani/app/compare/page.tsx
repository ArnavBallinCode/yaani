import type { Metadata } from "next";
import { Compare } from "./compare";
import "../tool.css";
import "./compare.css";

export const metadata: Metadata = {
  title: "Yaani: what they said, what the paper says",
  description: "Tell Yaani what the seller promised and show it the paper. It puts each promise beside the line that settles it, in English, Hindi or Marathi.",
};

export default function ComparePage() {
  return <Compare />;
}
