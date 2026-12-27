import { ClipPlayers } from "./clip-players";
import { transcript } from "./transcript";

export const clips = [
  { title: "The upfront fee", asset: "yaani-fee-15s", screen: "fee" },
  { title: "Why Agree stays locked", asset: "yaani-yes-15s", screen: "locked" },
];

export function LoanClips() {
  const replays = clips.map(clip => ({ ...clip, transcript: transcript(clip.asset, "en").join(" ") }));
  return <ClipPlayers clips={replays} />;
}
