import { Screening } from "../screening";
import { Screens } from "../screens";

export const metadata = {
  title: "When can I cash out my policy? | Yaani",
  description: "Watch a Hindi speaker try Yaani without coaching and hear why we now ask a follow-up question.",
  openGraph: { images: ["/yaani-field.png"] },
};

export default function FieldFilm() {
  return (
    <Screening film="field" title="“When can I cash out my policy?”"
      intro="A Hindi speaker tries Yaani for the first time without coaching. Recorded and shared with permission.">
      <div className="actions">
        <a className="button" href="/benchmarks#field">Try both answers now</a>
        <a className="button second" href="/compare">Ask about an agreement</a>
      </div>
      <p className="fine">
        The recording ends during Yaani’s reply. We added close-ups of the screen for legibility.
        The last card describes a change we’ve since made. Yaani now asks whether the person means
        a scheduled payout or closing the policy early. We checked it separately using a fictional policy.
      </p>
      <Screens title="What he saw in Hindi" items={["term", "timeline"]} />
      <Screens id="replay" title="What changed on a separate fictional policy" items={["date", "exit"]} />
      <a className="button" href="/benchmarks#field">Try both choices</a>
    </Screening>
  );
}
