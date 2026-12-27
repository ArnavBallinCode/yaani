import { Screening } from "../screening";
import { LoanClips } from "../loan-clips";
import { Screens } from "../screens";
import styles from "../screens.module.css";

export const metadata = {
  title: "What unlocks the agreement? | Yaani",
  description: "Watch the loan widget in a fictional lender’s form, from the first guess to the lender’s server check.",
  openGraph: { images: ["/yaani-embed.jpg"] },
};

export default function EmbedFilm() {
  return (
    <Screening film="embed" title="What unlocks the agreement?"
      intro="Fictional loan · 1 min 3 sec · Typed answers and selected Bulbul prompts in English">
      <div className="actions">
        <a className="button" href="/demo/loan">Try the same loan</a>
        <a className="button second" href="/sarvam">Follow a spoken answer</a>
      </div>
      <p className="fine">
        We recorded the embedded widget and sample lender on a local build with scripted replies.
        After two correct answers the borrower chooses whether to agree. The lender’s server checks the single-use
        confirmation against the terms it showed. No money moves.{" "}
        <a href="https://github.com/ArnavBallinCode/yaani/blob/main/docs/PHONE-QA.md#embedded-loan-and-number-entry">Reproduce the browser checks</a>.
      </p>
      <section className={styles.clips} id="clips" aria-labelledby="clips-title">
        <h2 id="clips-title">Two moments in the loan check</h2>
        <p>Hear what comes out first, then see what happens when the borrower just says yes.</p>
        <LoanClips />
      </section>
      <Screens title="Before and after the check" items={["locked", "choice"]} />
    </Screening>
  );
}
