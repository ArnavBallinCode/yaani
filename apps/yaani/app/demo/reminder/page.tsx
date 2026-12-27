import { loanFixture } from "@yaani/core/server";
import { reminderLines } from "@/lib/reminder";
import { Reminder } from "./reminder";
import "../../tool.css";
import "../journey.css";
import "./reminder.css";

export const metadata = {
  title: "Hear the fee in your own voice | Yaani",
  description: "Try a one-time AI voice reminder for a fictional loan. Read the original terms and check the fee.",
};

export default function Page() {
  return <Reminder lines={reminderLines} quote={loanFixture.facts.fee.quotes[0].text} />;
}
