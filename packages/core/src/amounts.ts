// The way spoken parts combine is adapted from Samjha's src/lib/numbers.ts, with its author's permission.
import { normaliseWord } from "./amounts/normalise";
import { ENGLISH, HINDI, HINDI_ROMAN, type CountUnit, type Word, type WordTable } from "./amounts/words";
import { MARATHI } from "./amounts/words-marathi";

export type AmountLang = "en" | "hi" | "mr";

export interface Amount {
  value: number;
  /** "INR" only with a rupee marker beside the number. A bare number is "none". */
  unit: "INR" | CountUnit | "none";
  /** Where the number itself sits in the input, without its rupee marker or unit word. */
  start: number;
  end: number;
  text: string;
  /**
   * Set when an amount was said here but could not be read, as in "<unknown word> hazaar", or is
   * too large to hold. `value` is then 0 and means nothing. The span includes the unknown word.
   * Treat the whole answer as unclear, even when it holds other amounts.
   */
  unreadable?: true;
}

/**
 * Hindi in Devanagari is read in English text too, so a mixed answer cannot hide a second amount.
 * Hindi in Latin letters is read there only once a word shows that the text is Hindi, because "do" and
 * "saath" are too easy to confuse in plain English.
 */
const TABLES: Record<AmountLang, WordTable[]> = {
  en: [ENGLISH, HINDI],
  hi: [ENGLISH, HINDI, HINDI_ROMAN],
  // Hindi words stay readable, because people mix the two. Marathi in Latin letters is not read: "don" is too easy to mistake.
  mr: [MARATHI, ENGLISH, HINDI],
};

interface Token {
  start: number;
  end: number;
  raw: string;
  digits: boolean;
  word: Word;
  /** Only spaces or a hyphen stand between this token and the one before it. */
  joined: boolean;
}

interface Part {
  value: number;
  /** Index of the first token after the part. */
  next: number;
}

const DIGIT = "[0-9०-९]";
const TOKEN = new RegExp(
  `(?<![\\p{L}\\p{M}0-9०-९.])\\.${DIGIT}+|${DIGIT}+(?:,${DIGIT}+)*(?:\\.${DIGIT}+)*[½¼¾]?|[½¼¾₹%]|\\p{L}[\\p{L}\\p{M}\\u200c\\u200d]*`,
  "gu",
);
const GROUPED = /^(?:\d+|\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})*,\d{3})?(?:\.\d+)?$/;
const VULGAR: Record<string, number> = { "½": 0.5, "¼": 0.25, "¾": 0.75 };
const DIGIT_SUFFIX: Record<string, Word> = {
  k: { scale: 1e3 },
  l: { scale: 1e5 },
  cr: { scale: 1e7 },
  x: { unit: "times" },
};
const ORDINAL = /^(?:st|nd|rd|th|वां|वीं|वें|वाँ)$/;
/** "बता दो" and "kar do" are "tell" and "do it"; "ke saath" is "with". */
const HELPER_BEFORE = /^(?:दे|बता|कर|बोल|दिला|लिख|समझा|de|bata|kar|bol|dila|likh|samjha|के|ke)$/;
/** "दो का", "ek par": of two, on one. */
const CASE_MARKER = /^(?:का|के|की|पर|पे|ka|ke|ki|pe|par)$/;
/** "दो जुर्मानों के": two of something that can be counted, so the word is not "give". */
const COUNTED = /^(?:जुर्मान(?:े|ों)|भुगतान(?:ों)?|पेमेंट|चूक|लेट|देर)$/;
const DETERMINER = /^(?:that|this|which|no|any|every|each|the|other|another|last|next|first)$/;
const NEGATION = /^(?:no|not|नहीं|नही|नाही|नाहीत|nahi|nahin)$/;
/** "500 महीने का" means ₹500 a month. No contract here runs for 30 years. */
const MAX_PERIODS = 360;

function lookUp(raw: string, tables: WordTable[]): Word {
  const found = tables.map((t) => t.words.get(t.fold(raw))).filter((w) => w !== undefined);
  return Object.assign({}, ...found.reverse());
}

function tokenise(text: string, tables: WordTable[]): Token[] {
  const tokens: Token[] = [];
  const push = (start: number, raw: string, digits: boolean, word: Word) => {
    const before = tokens.at(-1);
    const gap = before ? text.slice(before.end, start) : "";
    // "500-1000" and "1 lakh-50 thousand" are ranges, "seventy-six" is one number.
    const joined = before !== undefined && (digits ? /^\s*$/ : /^[\s\-‐‑]*$/).test(gap);
    tokens.push({ start, end: start + raw.length, raw, digits, word, joined });
  };

  for (const match of text.matchAll(TOKEN)) {
    const raw = match[0];
    const start = match.index;
    if (/^[.0-9०-९½¼¾]/.test(raw)) {
      const plain = raw.replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x966));
      const part = VULGAR[plain.at(-1)!] ?? 0;
      const number = part ? plain.slice(0, -1) : plain;
      if (GROUPED.test(number)) {
        push(start, raw, true, { num: Number(number.replaceAll(",", "") || 0) + part });
      } else {
        // "500,1000" or "25.12.2026": keep every piece, so the answer looks ambiguous, not certain.
        for (const piece of plain.matchAll(/\d+/g)) {
          const at = start + piece.index;
          push(at, text.slice(at, at + piece[0].length), true, { num: Number(piece[0]) });
        }
      }
      continue;
    }

    const before = tokens.at(-1);
    let word = lookUp(raw, tables);
    if (before?.digits) {
      const glued = before.end === start;
      const name = normaliseWord(raw);
      const suffix = Object.hasOwn(DIGIT_SUFFIX, name) ? DIGIT_SUFFIX[name] : undefined;
      if (glued && ORDINAL.test(raw.toLowerCase())) before.word = {};
      else if (suffix && (glued || (name !== "l" && /^\s+$/.test(text.slice(before.end, start))))) word = suffix;
    }
    // Speech recognition often writes सौ as सो, and people type sau as "so". Both are otherwise "so".
    const isSo = raw === "सो" || (tables.includes(HINDI_ROMAN) && raw.toLowerCase() === "so");
    if (isSo && before && !before.digits && before.word.num !== undefined && !before.word.english && !before.word.weak) word = { scale: 100 };
    if (Object.keys(word).length === 0) {
      const fused = splitFused(raw, tables);
      if (fused) {
        push(start, raw.slice(0, fused.at), false, fused.head);
        push(start + fused.at, raw.slice(fused.at), false, fused.scale);
        continue;
      }
    }
    push(start, raw, false, word);
  }
  return tokens;
}

/** पांचसौ, paanchsau */
function splitFused(raw: string, tables: WordTable[]) {
  if (raw.length > 30) return null;
  const tail = /(?:सौ|शें?(?:च्या|चा|ची|चे|चं|च)?|हज़ार|हज़ार|हजार|लाख|sau|hazaar|hazar|thousand|hundred|lakh)$/i.exec(raw);
  if (!tail) return null;
  const head = lookUp(raw.slice(0, tail.index), tables);
  const scale = lookUp(tail[0], tables);
  if (head.num === undefined || scale.scale === undefined) return null;
  return { at: tail.index, head, scale };
}

/** साढ़े 5 is 5.5, and साढ़े 47,000 is 47,500: the half belongs to the thousand. */
function addFraction(fraction: number, value: number): number {
  const unit = value < 100 ? 1 : ([1e7, 1e5, 1e3, 100].find((u) => value % u === 0) ?? 1);
  return value + fraction * unit;
}

class Reader {
  constructor(
    private readonly text: string,
    private readonly tokens: Token[],
  ) {}

  read(): Amount[] {
    const amounts: Amount[] = [];
    /** Tokens before this index already belong to an earlier number. */
    let free = 0;
    let i = 0;
    while (i < this.tokens.length) {
      const number = this.number(i);
      if (!number) {
        i++;
        continue;
      }
      const first = this.tokens[i]!;
      const last = this.tokens[number.next - 1]!;
      const marked = i > free && this.currencyBefore(i);
      const after = marked ? null : this.unitAfter(number.next, number.value);
      const unit = marked ? "INR" : (after?.unit ?? "none");
      const unknownWord = this.followsUnknownWord(i);
      if (unknownWord || this.readsAsNumber(i, number, marked, after !== null)) {
        // Fixes 76.4 * 1000 = 76400.00000000001
        const value = Number(number.value.toPrecision(15));
        const start = unknownWord && i > free ? this.tokens[i - 1]!.start : first.start;
        const place = { unit, start, end: last.end, text: this.text.slice(start, last.end) };
        if (unknownWord || value > Number.MAX_SAFE_INTEGER) amounts.push({ value: 0, ...place, unreadable: true });
        else amounts.push({ value, ...place });
      }
      i = after?.next ?? number.next;
      free = i;
    }
    return amounts;
  }

  /** The word at i, if it continues the phrase. */
  private at(i: number): Word {
    const token = this.tokens[i];
    return token?.joined ? token.word : {};
  }

  /** "seventy six", "साढ़े पाँच", "one and a half", 76.4 */
  private small(i: number): (Part & { english: boolean }) | null {
    const token = this.tokens[i];
    if (!token) return null;
    const { word } = token;

    if (word.fraction !== undefined) {
      const inner = this.at(i + 1).num === undefined ? null : this.small(i + 1);
      if (inner) {
        const value = addFraction(word.fraction, inner.value);
        return value >= 0 ? { value, next: inner.next, english: false } : null;
      }
      // सवा लाख and पौन लाख exist; साढ़े लाख does not.
      if (this.at(i + 1).scale && word.fraction !== 0.5) return { value: 1 + word.fraction, next: i + 1, english: false };
      return null;
    }
    if (word.part !== undefined) {
      const next = this.at(i + 1).a ? i + 2 : i + 1;
      return this.at(next).scale ? { value: word.part, next, english: false } : null;
    }
    if (word.num === undefined) return null;

    let value = word.num;
    let next = i + 1;
    const english = word.english === true;
    const ones = this.at(next);
    if (english && value >= 20 && value % 10 === 0 && ones.english && ones.num! > 0 && ones.num! < 10) {
      value += ones.num!;
      next++;
    }
    const part = this.andPart(next);
    if (part && Number.isInteger(value)) {
      value += part.value;
      next = part.next;
    }
    return { value, next, english };
  }

  /** "and a half" */
  private andPart(i: number): Part | null {
    const value = this.at(i + 2).part;
    return this.at(i).and && this.at(i + 1).a && value !== undefined ? { value, next: i + 3 } : null;
  }

  /** A number below the next big multiplier: "four hundred fifty", "two fifty", or an implied 1 before "thousand". */
  private group(i: number): Part | null {
    const token = this.tokens[i];
    if (!token) return null;
    const small = this.small(i);
    if (!small && !token.word.scale) return null;
    let { value, next } = small ?? { value: 1, next: i };

    if (small?.english && Number.isInteger(value) && value < 100 && value % 10 !== 0 && this.at(next).english) {
      const pair = this.small(next);
      // "two fifty", "sixty seven fifty". "fifty sixty" is a guess at a range, so it stays two numbers.
      if (pair && Number.isInteger(pair.value) && pair.value >= 10 && !this.at(pair.next).scale) {
        return { value: value * 100 + pair.value, next: pair.next };
      }
    }

    const hundred = next === i ? token : this.tokens[next];
    if (hundred?.word.scale !== 100 || (next !== i && !hundred.joined)) return { value, next };
    const whole = Number.isInteger(value);
    value *= 100;
    next++;
    if (!whole) return { value, next };

    const rest = this.remainder(next, 100);
    if (rest) {
      const scale = this.at(rest.next).scale;
      // English says "one hundred fifty thousand". Hindi uses lakh, so पाँच सौ एक हज़ार is 500, then 1000.
      const english = normaliseWord(hundred.raw).startsWith("hundred");
      if (!scale || (scale > 100 && english)) return { value: value + rest.value, next: rest.next };
    }
    return { value, next };
  }

  /** What may be added after a multiplier: "[and] fifty" after "hundred", "400" after हज़ार. */
  private remainder(i: number, below: number): Part | null {
    const start = this.at(i).and ? i + 1 : i;
    const token = this.tokens[start];
    // "76 thousand and 400" could be two amounts, so only words join across "and".
    if (!token?.joined || (start > i && token.digits) || (token.word.scale && !token.word.num)) return null;
    const part = below === 100 ? this.small(start) : this.group(start);
    if (!part || part.value >= below || !Number.isInteger(part.value)) return null;
    if (this.at(part.next).scale) return part;
    const unit = this.unitAfter(part.next, part.value)?.unit;
    // हज़ार दो: "give a thousand", unless a unit shows that दो is a number.
    if (token.word.weak === "other" && part.next === start + 1 && !unit) return null;
    // एक हज़ार दो किस्तों के: 1000 for 2 instalments, not 1002 instalments.
    if (unit && unit !== "INR" && part.value < below / 10) return null;
    return part;
  }

  private number(i: number, commas = 2): Part | null {
    const first = this.group(i);
    if (!first) return null;
    let total = 0;
    let { value, next } = first;
    let lastScale = Infinity;
    for (;;) {
      let scale = next === i ? this.tokens[i]!.word.scale : this.at(next).scale;
      if (!scale || scale === 100) return { value: total + value, next };
      next++;
      // दो लाख करोड़
      for (let more = this.at(next).scale; more && more > scale; more = this.at(next).scale) {
        scale *= more;
        next++;
      }
      total += value * scale;
      lastScale = scale;
      const half = this.andPart(next);
      if (half) return { value: total + half.value * scale, next: half.next };
      if (!Number.isInteger(value)) return { value: total, next };

      const rest = this.remainder(next, lastScale);
      if (!rest) {
        const more = commas > 0 ? this.afterComma(i, next, lastScale, commas - 1) : null;
        return more ? { value: total + more.value, next: more.next } : { value: total, next };
      }
      const following = this.at(rest.next).scale;
      if (following === undefined) return { value: total + rest.value, next: rest.next };
      // बारह हज़ार सात हज़ार: the second one starts a new number.
      if (following >= lastScale || following === 100) return { value: total, next };
      value = rest.value;
      next = rest.next;
    }
  }

  /**
   * "four hundred" in "seventy-six thousand, four hundred". Lists, choices and corrections stay
   * apart: "one thousand, five hundred or six hundred", "एक हज़ार, पाँच सौ नहीं".
   */
  private afterComma(first: number, i: number, below: number, commas: number): Part | null {
    const token = this.tokens[i];
    if (!token || !/^,\s*$/.test(this.text.slice(this.tokens[i - 1]!.end, token.start))) return null;
    if (token.word.scale && token.word.num === undefined) return null;
    if (this.tokens[first]!.joined && NEGATION.test(normaliseWord(this.tokens[first - 1]!.raw))) return null;
    const part = this.number(i, commas);
    if (!part || part.value < 100 || part.value >= below || !Number.isInteger(part.value)) return null;
    // "76 thousand, 400" may be two amounts, as "1,000, 500" is.
    if (token.digits && part.next === i + 1) return null;

    const after = this.unitAfter(part.next, part.value);
    if (after && after.unit !== "INR") return null;
    const end = after?.next ?? part.next;
    if (NEGATION.test(normaliseWord(this.tokens[end]?.raw ?? ""))) return null;
    for (const next of [end, end + 1]) {
      const word = this.tokens[next]?.word;
      const counts = this.at(next + 1).unit !== undefined;
      if ((word?.num !== undefined || word?.scale !== undefined) && !counts) return null;
    }
    return part;
  }

  private unitAfter(i: number, value: number): { unit: Amount["unit"]; next: number } | null {
    const before = this.tokens[i - 1]!;
    if (/^\s*\/-/.test(this.text.slice(before.end, before.end + 4))) return { unit: "INR", next: i };
    let next = i;
    // "two missed instalments", but never "1000 extra ... months"
    if (value < 100) while (next < i + 3 && this.at(next).adjective) next++;
    const { unit, currency } = this.at(next);
    if (currency) {
      // In "500 ₹1000" the sign belongs to the second number.
      if (this.tokens[next]!.raw === "₹" && this.at(next + 1).num !== undefined) return null;
      return { unit: "INR", next: next + 1 };
    }
    if (unit) {
      // "500 times 2" is ₹500 doubled, not a count of 500.
      if (unit === "times" && value >= 100) return null;
      if ((unit === "months" || unit === "instalments") && value > MAX_PERIODS) return null;
      return { unit, next: next + 1 };
    }
    if (this.tokens[next]?.raw.toLowerCase() === "per" && this.tokens[next + 1]?.raw.toLowerCase() === "cent") {
      return { unit: "percent", next: next + 2 };
    }
    return null;
  }

  private currencyBefore(i: number): boolean {
    const before = this.tokens[i - 1];
    if (!before?.word.currency) return false;
    return /^[\s.:]{0,5}$/.test(this.text.slice(before.end, this.tokens[i]!.start));
  }

  /** A bare "thousand" after a word that is probably a number we could not read. */
  private followsUnknownWord(i: number): boolean {
    const { word, joined } = this.tokens[i]!;
    return word.scale !== undefined && !word.plural && joined && !this.tokens[i - 1]!.word.lead;
  }

  /** Turns away एक, दो, "one" and "thousands" where they are not numbers. */
  private readsAsNumber(i: number, number: Part, marked: boolean, hasUnit: boolean): boolean {
    const token = this.tokens[i]!;
    const before = this.tokens[i - 1];
    const beforeName = before && token.joined ? normaliseWord(before.raw) : "";

    if (token.word.scale && token.word.num === undefined) {
      return !token.word.plural;
    }
    if (!token.word.weak || number.next > i + 1 || hasUnit) return true;

    const other = token.word.weak === "other";
    if (marked && !other) return true;
    const latinHindi = other && /^[a-z]/i.test(token.raw);
    if (this.tokens.length === 1) return !latinHindi;
    if (!token.word.english && CASE_MARKER.test(normaliseWord(this.tokens[i + 1]?.raw ?? ""))) return true;
    if (DETERMINER.test(beforeName)) return false;
    if (other && COUNTED.test(normaliseWord(this.tokens[i + 1]?.raw ?? ""))) return true;
    // "एक या दो", "one or two"
    if (this.at(i + 1).or && this.tokens[i + 2]?.word.num !== undefined) return true;
    return before?.word.or === true && this.tokens[i - 2]?.word.num !== undefined && i === this.tokens.length - 1;
  }

  /** दो and saath straight after a helper word are never numbers. */
  dropHelpers(): this {
    this.tokens.forEach((token, i) => {
      const before = this.tokens[i - 1];
      if (token.word.weak !== "other" || !before || !token.joined) return;
      const name = normaliseWord(before.raw);
      const isWith = /^s/i.test(token.raw);
      const helper = HELPER_BEFORE.test(name) && isWith === (name === "ke" || name === "के");
      if (helper) token.word = { lead: true };
    });
    return this;
  }
}

/** Words of the Latin Hindi table that are also English, so they do not show that a text is Hindi. */
const ALSO_ENGLISH = new Set("do to teen char das bees me ye fees charge miss pure din pone ban ten so sat nave".split(" "));

/** True for Hindi typed in Latin letters: "ek hazaar rupaye". People type it under English too. */
export function isHinglish(text: string): boolean {
  return (text.toLowerCase().match(/[a-z]+/g) ?? []).some(
    (word) => HINDI_ROMAN.words.has(HINDI_ROMAN.fold(word)) && !ENGLISH.words.has(normaliseWord(word)) && !ALSO_ENGLISH.has(word),
  );
}

/**
 * Every number in the text, in order. Pure and deterministic: no model takes part.
 * When a phrase is ambiguous it returns more numbers rather than one guess, so grading asks again.
 */
export function readAmounts(text: string, lang: AmountLang): Amount[] {
  return new Reader(text, tokenise(text, TABLES[lang !== "mr" && isHinglish(text) ? "hi" : lang])).dropHelpers().read();
}
