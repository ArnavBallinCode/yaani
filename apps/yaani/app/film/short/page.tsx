import { Screening } from "../screening";
import { Screens } from "../screens";

export const metadata = {
  title: "Yaani in under a minute",
  description: "Hear why the loan falls short, then see how a question in Hindi led to two different answers.",
  openGraph: { images: ["/yaani-short.png"] },
};

export default function ShortFilm() {
  return (
    <Screening film="short" title="Is “I understood” enough?"
      intro="A fictional loan and a first-time user’s policy question in 58 seconds.">
      <div className="actions">
        <a className="button" href="/demo">Try the loan step by step</a>
        <a className="button second" href="/film">Watch the full film</a>
      </div>
      <p className="fine">
        The loan replies are scripted. The <a href="/film/field">Hindi field test</a> was recorded with permission.
        We replayed the question on a fictional policy to show the change.
      </p>
      <Screens title="Two reasons to ask again" items={["locked", "meanings"]} />
    </Screening>
  );
}
