import { Screening } from "../screening";
import { Screens } from "../screens";

export const metadata = {
  title: "Can you hear the guess? | Yaani",
  description: "Hear how Yaani handled six synthetic answers to one fictional loan question in English, Hindi and Marathi.",
  openGraph: { images: ["/yaani-replies.jpg"] },
};

export default function Voices() {
  return (
    <Screening film="voices" title="Can you hear the guess?"
      intro="Six synthetic replies to one loan question · English, Hindi and Marathi with English captions">
      <div className="actions">
        <a className="button" href="/listen">Judge two replies yourself</a>
        <a className="button second" href="/demo/loan">Try the full loan</a>
      </div>
      <p className="fine">
        All six replies mention the same amount. Sarvam Bulbul generated the voices, Saaras transcribed them and
        Yaani checked the answers. The film shows saved results from a replay of these selected clips.
        “Accepted” means the answer passed this one question.
      </p>
      <p className="fine">
        <a href="/benchmarks">See all the results, including missed answers</a> or{" "}
        <a href="https://github.com/ArnavBallinCode/yaani/blob/main/docs/LOAN-AUDIO.md">check the original clips</a>.
      </p>
      <Screens title="One pair of synthetic replies" items={["pair", "outcome"]} />
    </Screening>
  );
}
