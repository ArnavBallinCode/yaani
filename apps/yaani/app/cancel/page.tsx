import type { Metadata } from "next";
import { CancelPage } from "./cancel";
import "../tool.css";
import "./cancel.css";

export const metadata: Metadata = {
  title: "Yaani | How long do you have to cancel?",
  description: "Paste your terms or add a photo. Yaani finds the line that lets you cancel, counts the days left and puts the last safe day in your calendar.",
};

export default function Page() {
  return <CancelPage />;
}
