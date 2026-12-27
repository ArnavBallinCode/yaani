import { Screening } from "../screening";
import { Screens } from "../screens";

export const metadata = {
  title: "What happens before you agree? | Yaani",
  description: "Watch Yaani explain a fictional loan, compare offers, rehearse a lender conversation and challenge the grading rules.",
  openGraph: { images: ["/yaani-walkthrough.png"] },
};

export default function Film() {
  return (
    <Screening film="walkthrough" title="What happens before you agree?"
      intro="Fictional loan · 1 min 54 sec · Hindi opening with English captions">
      <div className="actions">
        <a className="button" href="/demo/loan">Try the loan by voice or text</a>
        <a className="button second" href="/offers?sample=1">Compare both offers</a>
      </div>
      <p className="fine">
        Compare the <a href="/guide-en.mp4">English original</a> with the <a href="/guide-hi.mp4">Hindi dub</a> in the first 40 seconds.
        Sarvam Content Studio dubbed the guide. We recorded one Hindi line again with Bulbul.{" "}
        <a href="https://github.com/ArnavBallinCode/yaani/tree/main/dubbing">See the subtitles and how we checked the amounts</a>.
      </p>
      <p className="fine">Recorded on 27 December 2026. The agent follows a typed script. The grading figures show saved tests at recording time. <a href="/benchmarks">See current results</a>.</p>
      <Screens title="Check the figures on screen" items={["fee", "offers"]} />
    </Screening>
  );
}
