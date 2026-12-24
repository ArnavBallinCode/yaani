import { MOUTH_FPS } from "./view";

/** The words said just before an interruption were probably talked over, so it goes back at least this far. */
const LEAST = 1;
/** For a voice that was never measured. */
const PLAIN = 2;

/** Where to pick a line up again: after the last pause in the voice, so it starts on a whole phrase. `mouth` is a `Line`'s loudness. */
export function resumeAt(mouth: string, seconds: number): number {
  if (!mouth) return Math.max(0, seconds - PLAIN);
  const heard = mouth.slice(0, Math.max(0, Math.floor((seconds - LEAST) * MOUTH_FPS)));
  const pause = [...heard.matchAll(/a{2,}(?!a|$)/g)].at(-1);
  return pause ? (pause.index + pause[0].length) / MOUTH_FPS : 0;
}
