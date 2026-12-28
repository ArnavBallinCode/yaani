import { Screening } from "../screening";

export const metadata = {
  title: "Would this loan cover your course? | Yaani",
  description: "A loan agreement, two checks before signing, and two questions from first-hand tests of Yaani.",
  openGraph: { images: ["/yaani-agreement.png"] },
};

export default function AgreementFilm() {
  return (
    <Screening film="agreement" title="Would this loan cover your course?"
      intro="The bill and the approved loan are both ₹80,000. Watch what happens when the borrower ticks the box.">
      <div className="actions">
        <a className="button" href="/demo/agreement">Try the full agreement</a>
        <a className="button second" href="/sarvam">How Sarvam helps</a>
      </div>
      <p className="fine">
        The first 56 seconds show a local build with a fictional lender, scripted typed replies and selected
        Bulbul prompts. The server checks a single-use confirmation. No money moves.
      </p>
      <p className="fine">
        A <a href="/film/field">first-time user</a> asked about cashing out a policy in Hindi.
        We tested the clarification separately on a fictional policy. In a <a href="/film/community">different loan</a>,
        Yaani couldn’t find a date for returning the original papers. Both recordings are shared with permission.
      </p>
      <p className="fine">
        <a href="/benchmarks">See which answers the check missed</a> · <a href="/extension">Try the browser extension</a>
      </p>
    </Screening>
  );
}
