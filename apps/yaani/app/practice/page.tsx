import type { Metadata } from "next";
import { PracticeCall } from "./practice";
import "../tool.css";
import "./practice.css";

export const metadata: Metadata = {
  title: "Yaani | Practise with a pushy loan agent",
  description: "A made-up loan agent wants a quick yes. Ask the right questions and find the costs before you agree.",
};

export default function Page() {
  return <PracticeCall />;
}
