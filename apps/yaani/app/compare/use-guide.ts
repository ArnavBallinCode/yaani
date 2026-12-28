import { readAmounts } from "@yaani/core";
import { useCallback, useEffect, useRef, useState } from "react";
import { bonusText } from "@/lib/bonus-text";
import { CHECK, type Item } from "@/lib/compare-items";
import type { Sums } from "@/lib/compare-view";
import { dayText, isBareDay, type Day } from "@/lib/day";
import { saysTotal } from "@/lib/policy-sums";
import { saysTime } from "@/lib/spoken-time";
import type { Asked, SummaryLang, SummaryLine } from "@/lib/summary-view";
import { errorText } from "@/lib/ui-text";
import type { ErrorCode } from "@/lib/view";
import type { HelperMood } from "../helper";
import type { Reader } from "../tool";
import { useAsk } from "../widget/ask";
import { useHeard } from "./use-heard";

const ASK = "/api/v1/summary/ask";
const MAX_QUESTION = 300;
/** An answer is an amount and little else. A question has more words. */
const ANSWER_WORDS = 5;
const isAmount = (words: string, lang: SummaryLang) =>
  words.trim().split(/\s+/).length <= ANSWER_WORDS && !/[?？]/.test(words) && !isBareDay(words, lang) && readAmounts(words, lang).some(({ unit }) => unit === "INR" || unit === "none");

/** The voice of the page. `read` goes from one place to the end of its part, and `goOn` to the rest of the paper. */
export interface Voice extends Pick<Reader, "now" | "speaking" | "voiceDown" | "quiet" | "unlock" | "say"> {
  read(from: number): void;
  goOn(): void;
}
interface Source {
  lang: SummaryLang;
  told: string;
  paper: string;
  items: readonly Item[];
  sums: Sums | null;
  voice: Voice;
  /** The day that the policy started, once the person has said it. */
  start: Day | null;
  onStart: (day: Day) => void;
}

/** Whoever speaks on this page, it is one at a time: the voice that explains, the answer to a question, or the person. */
export function useGuide({ lang, told, paper, items, sums, voice, start, onStart }: Source) {
  const [isTyping, setTyping] = useState(false);
  /** Where the voice was when somebody stopped it. */
  const [held, setHeld] = useState<number | null>(null);
  const [isAsked, setAsked] = useState(false);
  const [answer, setAnswer] = useState<{ readonly words: string; readonly isRight: boolean; readonly reply: SummaryLine } | null>(null);
  /** The reply to a time that is on its way. */
  const checking = useRef<AbortController | null>(null);
  const [isChecking, setChecking] = useState(false);
  useEffect(() => () => checking.current?.abort(), []);
  const recordingFor = useRef<"question" | "answer">("question");
  /** The lines being read when it was stopped, so that "why?" makes sense. */
  const leaning = useRef<readonly string[]>([]);
  const ask = useAsk({ lang, errors: errorText[lang], path: ASK, extra: () => ({ text: paper, told, explaining: leaning.current, ...(start ? { start } : {}) }), sound: true, onAnswer: ({ start: said }) => { if (said) onStart(said); } });
  const { setNotice } = ask;

  /** It has asked, and waits for the person. */
  const isWaiting = sums !== null && isAsked && !answer?.isRight && voice.now === null;

  const now = voice.now === null ? undefined : items[voice.now];
  const key = now?.key;
  useEffect(() => {
    if (key) setHeld(null);
    if (key === CHECK) setAsked(true);
  }, [key]);

  /** Somebody who says until when they pay has a point, so the server's code checks that too. Null if something else began first. */
  async function aboutTime(words: string, otherwise: SummaryLine): Promise<SummaryLine | null> {
    const { signal } = (checking.current = new AbortController());
    setChecking(true);
    const body = JSON.stringify({ text: paper, lang, question: words.slice(0, MAX_QUESTION), telling: true, ...(start ? { start } : {}) });
    const response = await fetch(ASK, { method: "POST", signal, headers: { "content-type": "application/json" }, body }).catch(() => null);
    const reply = response?.ok ? ((await response.json().catch(() => null)) as Asked | null) : null;
    if (signal.aborted) return null;
    setChecking(false);
    if (reply?.start) onStart(reply.start);
    return reply?.line ?? otherwise;
  }
  /** Code checks the number. "I understood" is never enough, and anything unclear is asked again. */
  async function check(words: string) {
    if (!sums) return;
    const isRight = saysTotal(words, lang, sums.each, sums.total);
    const reply = isRight ? sums.right : saysTime(words, lang) ? await aboutTime(words, sums.again) : sums.again;
    if (!reply) return;
    setAnswer({ words, isRight, reply });
    void voice.say(reply).then((isHeard) => { if (isRight && isHeard) voice.goOn(); });
  }
  const onWords = useRef<(words: string) => void>(() => {});
  onWords.current = (words) => {
    // Somebody who was just asked may answer with the microphone that is always there.
    const isAnswer = recordingFor.current === "answer" || (isWaiting && isAmount(words, lang));
    if (isAnswer) void check(words);
    else void ask.send(words.slice(0, MAX_QUESTION));
  };
  const mic = useHeard(
    lang,
    useCallback((words: string) => onWords.current(words), []),
    useCallback((code: ErrorCode) => {
      setNotice(errorText[lang][code]);
      if (code === "no_mic" && recordingFor.current === "question") setTyping(true);
    }, [lang, setNotice]),
  );

  /** Everybody stops, because the person has something to say. Must run inside a tap: phones allow the reply to be heard only then. */
  function hush() {
    if (voice.now !== null) setHeld(voice.now);
    leaning.current = now?.quotes ?? [];
    mic.stop(false);
    checking.current?.abort();
    setChecking(false);
    voice.quiet();
    ask.clear();
    voice.unlock();
    ask.unlock();
  }
  function listen(from: number) {
    hush();
    setHeld(null);
    setTyping(false);
    voice.read(from);
  }
  function record(what: "question" | "answer") {
    if (mic.recording) return mic.stop();
    hush();
    setTyping(false);
    if (what === "answer") setAnswer(null);
    recordingFor.current = what;
    void mic.start();
  }

  const isBusy = mic.isHearing || ask.busy || isChecking;
  const isReading = voice.now !== null;
  const mood: HelperMood = mic.recording ? "listening" : voice.speaking || ask.speaking ? "talking" : isBusy || isReading ? "thinking" : "idle";
  return {
    mood, mic, ask, isBusy, isReading, isTyping, answer, held, start,
    listen, record,
    /** Puts the answer away, so that the page can be seen again. */
    shut: () => { ask.clear(); setTyping(false); },
    stop: () => { voice.quiet(); ask.clear(); },
    carryOn: () => listen(held ?? 0),
    type: () => { hush(); setTyping(true); },
    /** Every date, counted from this day. */
    tellStart: (day: Day) => { hush(); setHeld(null); setTyping(false); onStart(day); void ask.send(dayText(day, lang)); },
    /** The bonus at this rate, added to the fixed money. */
    tellRate: (rate: string) => { hush(); setHeld(null); setTyping(false); void ask.send(bonusText[lang].ask(rate)); },
    send: (question: string) => { hush(); void ask.send(question); },
    tell: (words: string) => { hush(); void check(words); },
  };
}
export type GuideState = ReturnType<typeof useGuide>;
