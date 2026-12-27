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
        We tested the new follow-up separately on a fictional policy.{" "}
        <a href="/offers?sample=1">Compare the two offers</a>.
      </p>
      <Screens title="A closer look at the examples" items={["fee", "offers", "meanings"]} />
    </Screening>
  );
}
