import { walkthrough } from "@/lib/walkthrough";
import { LoanClips } from "../film/loan-clips";
import { Journey } from "./journey";
import "../tool.css";
import "./journey.css";

export const metadata = {
  title: "Try a fictional loan step by step | Yaani",
  description: "Try the locked agreement, hear the fee explained, compare two offers and question a scripted loan agent in English, Hindi or Marathi.",
};

export default function Demo() {
  return (
    <Journey examples={{ en: walkthrough("en"), hi: walkthrough("hi"), mr: walkthrough("mr") }}>
      <LoanClips />
    </Journey>
  );
}
