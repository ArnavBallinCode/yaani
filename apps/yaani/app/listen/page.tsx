import { loanFixture } from "@yaani/core/server";
import { siteLang } from "@/lib/site-lang";
import { Player } from "./player";

export const metadata = {
  title: "Who got the fee right? | Yaani",
  description: "Compare two spoken replies to the same loan question. Hear what Yaani accepted, what it questioned and where it made a mistake.",
};

export default async function Listen() {
  const { lang } = await siteLang();
  const check = loanFixture.steps.find(s => s.id === "check2")!;
  function question(version: "first" | "retry") {
    const q = check[version];
    if (q.kind !== "amount" || q.topic.kind !== "late_charge" || q.truth !== q.topic.missed * q.topic.charge) {
      throw new Error("The sample must use the checked late charge");
    }
    return {
      text: loanFixture.scripts[q.question].text,
      equation: `${q.topic.missed} × ₹${q.topic.charge.toLocaleString("en-IN")} = ₹${q.truth.toLocaleString("en-IN")}`,
    };
  }
  return (
    <Player initial={lang} line={loanFixture.facts.lateCharge.quotes[0].text}
      rule={loanFixture.scripts["loan.late"].text} two={question("first")} three={question("retry")} />
  );
}
