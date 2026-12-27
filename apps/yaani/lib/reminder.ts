import { LANGS, readAmounts, type Lang } from "@yaani/core";
import { loanFixture } from "@yaani/core/server";
import { reserveReminder } from "./limits";
import { money } from "./loan-text";
import { wavHasNoSpeech } from "./no-speech";
import { ServiceError, type Deps } from "./service";

const fee = loanFixture.facts.fee;
const amount = money(fee.value);

// The caller can choose a language, never the words or the amount.
export const reminderLines: Record<Lang, string> = {
  en: "In this example, they deduct a processing fee of " + amount + " before paying me.",
  hi: "इस उदाहरण में मुझे पैसे देने से पहले " + amount + " की प्रोसेसिंग फ़ीस काटी जाएगी।",
  mr: "या उदाहरणात मला पैसे देण्याआधी " + amount + " प्रोसेसिंग फी कापली जाईल.",
};

export function feeMatches(transcript: string, lang: Lang) {
  // An amount alone could describe money received or a fee that was waived.
  if (!/(?:\b(?:fees?|deduct\w*)\b|फ़?ीस?|काट|कट|काप)/iu.test(transcript) ||
      /(?:\b(?:no|not|never|\w+n['’]t|waived|interest|refunded|after)\b|नहीं|नही|नाही|नको|ब्याज|व्याज|बाद|नंतर)/iu.test(transcript)) return false;
  const [first, ...others] = readAmounts(transcript, lang);
  return !!first && !first.unreadable && !others.length && first.value === fee.value &&
    (first.unit === "INR" || first.unit === "none");
}

async function sampleOK(audio: Blob) {
  if (audio.type !== "audio/wav" || audio.size < 44 + 5 * 32_000 || audio.size > 44 + 15 * 32_000 || audio.size % 2) return false;
  const header = Buffer.from(await audio.slice(0, 44).arrayBuffer());
  return header.toString("ascii", 0, 4) === "RIFF" && header.readUInt32LE(4) === audio.size - 8 &&
    header.toString("ascii", 8, 16) === "WAVEfmt " && header.readUInt32LE(16) === 16 &&
    header.readUInt16LE(20) === 1 && header.readUInt16LE(22) === 1 && header.readUInt32LE(24) === 16000 &&
    header.readUInt32LE(28) === 32000 && header.readUInt16LE(32) === 2 && header.readUInt16LE(34) === 16 &&
    header.toString("ascii", 36, 40) === "data" && header.readUInt32LE(40) === audio.size - 44 &&
    !await wavHasNoSpeech(audio);
}

export async function makeReminder({ sarvam, db, now }: Deps, form: FormData) {
  const audio = form.get("audio");
  const lang = LANGS.find(code => code === form.get("lang"));
  if (form.get("consent") !== "own-voice-once") throw new ServiceError("not_allowed", 403);
  if (!lang || [...form.keys()].length !== 3 || !(audio instanceof Blob) || !await sampleOK(audio))
    throw new ServiceError("bad_request", 400);
  if (!await reserveReminder(db, now())) throw new ServiceError("voice_paused", 429);
  try {
    if (sarvam.reminder) {
      const { speech, transcript } = await sarvam.reminder(audio, reminderLines[lang], lang);
      if (feeMatches(transcript, lang)) return speech;
    }
  } catch {
    // Never echo service responses, reference clips or transcripts into logs.
  }
  throw new ServiceError("voice_unavailable", 503);
}
