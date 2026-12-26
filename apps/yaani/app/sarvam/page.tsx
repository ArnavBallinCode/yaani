import { loanFixture } from "@yaani/core/server";
import { money } from "@/lib/loan-text";
import { siteLang } from "@/lib/site-lang";
import { Walkthrough } from "./walkthrough";

export const metadata = {
  title: "How Yaani checks a spoken answer with Sarvam",
  description: "Hear one fictional loan explained in three languages. Compare a guess with a clear answer and see why Yaani asked again.",
};

export default async function Sarvam() {
  const { lang } = await siteLang();
  const { amount, fee, received } = loanFixture.facts;
  if (amount.value - fee.value !== received.value) throw new Error("The loan deduction must match the quoted deposit");
  return (
    <Walkthrough initial={lang} loan={amount.value} terms={[amount.quotes[0].text, fee.quotes[0].text]}
      equation={[money(amount.value), money(fee.value), money(received.value)]}
      explanation={loanFixture.scripts["loan.reveal_wrong"].text}
      question={loanFixture.scripts["loan.check1"].text} />
  );
}
