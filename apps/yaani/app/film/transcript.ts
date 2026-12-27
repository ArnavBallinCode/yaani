import { readFileSync } from "node:fs";

// Our caption files contain unnumbered cues with a timing line followed by text.
export function transcript(asset: string, lang: string) {
  return readFileSync(`public/${asset}.${lang}.vtt`, "utf8")
    .trim().split(/\r?\n\r?\n/).slice(1)
    .map(cue => cue.split(/\r?\n/).slice(1).join(" "));
}
