import type { Metadata } from "next";
import { LoanCostPage } from "./loan";
import "../tool.css";

export const metadata: Metadata = {
  title: "Yaani: what is this loan really costing you?",
  description: "Six numbers, and Yaani works out the true yearly rate of a loan, finds fees that aren't in the Key Facts Statement and writes the letter to send.",
};

export default function Page() {
  return <LoanCostPage />;
}
