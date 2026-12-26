import { walkthrough } from "@/lib/walkthrough";
import { Journey } from "./journey";
import "../tool.css";
import "./journey.css";

export const metadata = { title: "Try a loan from offer to repayment | Yaani" };

export default function Demo() {
  return <Journey examples={{ en: walkthrough("en"), hi: walkthrough("hi"), mr: walkthrough("mr") }} />;
}
