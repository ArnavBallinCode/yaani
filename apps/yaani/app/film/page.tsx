import { Screening } from "./screening";
import { Screens } from "./screens";

export const metadata = {
  title: "What happens before you agree? | Yaani",
  description: "See how a fee changes a loan, why saying yes leaves Agree locked and what a first-time user asked us in Hindi.",
  openGraph: { images: ["/yaani-story.png"] },
};

export default function Film() {
  return (
    <Screening film="story" title="What happens before you agree?"
      intro="Follow a fictional loan from the first guess to the final choice. Then hear the Hindi question that changed our policy reader.">
      <div className="actions">
        <a className="button" href="/demo/loan">Try the loan by voice or text</a>
        <a className="button second" href="/benchmarks#field">Try the policy question</a>
      </div>
      <p className="fine">
        The loan uses scripted replies. The <a href="/film/field">first-time user’s question</a> was recorded with permission.
        The recording ends during the reply. We tested the new follow-up separately on a fictional policy.
      </p>
      <a href="/film/community">Watch two people ask four loan questions and read community feedback →</a>
      <section className="follow" id="explore" aria-labelledby="explore-title">
        <h2 id="explore-title">Put the demo to the test</h2>
        <div>
          <article>
            <h3>Which loan costs less?</h3>
            <p>Both offers put the same amount in the bank. Pick one, then check how many instalments you would pay.</p>
            <a href="/offers?sample=1">Compare the two offers →</a>
          </article>
          <article>
            <h3>Would you accept both replies?</h3>
            <p>Hear two synthetic voices answer the same question. One mentions the right amount but sounds unsure.</p>
            <a href="/listen">Make your call →</a>
            <a href="/benchmarks#wording">See the test results</a>
          </article>
          <article>
            <h3>What unlocks Agree?</h3>
            <p>Trace a spoken answer through Sarvam, then see how a website checks the result before accepting it.</p>
            <a href="/sarvam">Follow the speech example →</a>
            <a href="/docs">Inspect the integration</a>
          </article>
        </div>
      </section>
      <aside className="bring">
        <h2>What if the website doesn’t use Yaani?</h2>
        <p>Bring the Chrome extension. Select a clause to hear it explained, or try a self-check on a fictional subscription right here.</p>
        <a href="/extension">Try the extension’s check without installing →</a>
      </aside>
      <Screens title="A closer look at the examples" items={["fee", "offers", "meanings"]} />
    </Screening>
  );
}
