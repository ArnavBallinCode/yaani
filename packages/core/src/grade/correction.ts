import { clean, type AnswerText } from "./text";

const MARKERS = /(?:^| )(?:no|nope|sorry|wait|i mean|actually|rather|correction|oops|नहीं|नही|सॉरी|माफ|बल्कि|nahi|nahin|balki)(?= |$)/u;
const LINKS = new Set(
  clean(
    "no nope sorry wait i mean actually rather correction oops oh uh um it is its thats rs re inr rupee rupees make नहीं नही सॉरी माफ करना कीजिए बल्कि रुपये रुपए रु है जी nahi nahin balki rupaye hai ji maaf karna",
  ).split(" "),
);

/** "500, no, 1,000": exactly two amounts, with nothing but a correction between them. */
export function isSelfCorrection({ raw, amounts }: AnswerText): boolean {
  if (amounts.length !== 2) return false;
  const between = clean(raw.slice(amounts[0]!.end, amounts[1]!.start)).match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
  return MARKERS.test(between.join(" ")) && between.every((word) => LINKS.has(word));
}
