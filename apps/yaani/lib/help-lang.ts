// Which language to answer in. Nobody has to choose one first: speaking or typing is enough.
import { READ_LANGS, SCRIPTS, type ReadLang } from "./summary-view";

/** These sound so alike that a short question can be taken for its neighbour. */
const NEIGHBOURS: readonly (readonly ReadLang[])[] = [["hi", "ur", "mai"], ["bn", "as"]];
/** Every language says "EMI" and "loan cancel", so a few English words aren't a change of language. */
const ENGLISH_WORDS = 4;

/** The language to go to, or the current one where a change would only be a guess. */
function settle(next: ReadLang, words: string, current: ReadLang): ReadLang {
  if (NEIGHBOURS.some((group) => group.includes(next) && group.includes(current))) return current;
  return next === "en" && words.trim().split(/\s+/).length < ENGLISH_WORDS ? current : next;
}

/** `code` is Sarvam's name for what it heard, such as "ta-IN", or null if it wasn't sure. */
export function spokenLang(code: string | null, said: string, current: ReadLang): ReadLang {
  const heard = READ_LANGS.find((lang) => `${lang}-IN` === code);
  return heard ? settle(heard, said, current) : current;
}

/** The letters come first. `guess` is the model's, and is needed for words typed in English letters, such as "EMI kya hai". */
export function typedLang(text: string, current: ReadLang, guess: unknown): ReadLang {
  const written = READ_LANGS.filter((lang) => lang !== "en" && SCRIPTS[lang].test(text));
  const options = written.length > 0 ? written : READ_LANGS;
  const guessed = options.find((lang) => lang === guess);
  if (!options.includes(current)) return guessed ?? options[0] ?? current;
  return guessed ? settle(guessed, text, current) : current;
}
