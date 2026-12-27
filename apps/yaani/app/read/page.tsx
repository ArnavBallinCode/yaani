import type { Metadata } from "next";
import { MAX_PAGE } from "@/lib/summary";
import { Reader } from "./reader";
import "../tool.css";
import "./read.css";

export const metadata: Metadata = { title: "Yaani | Check my agreement" };

export default function Page() {
  return <Reader limit={MAX_PAGE} />;
}
