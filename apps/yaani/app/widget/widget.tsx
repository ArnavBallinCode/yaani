"use client";

import type { CheckLang, DocId } from "@yaani/core";
import { Fragment, useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { checkWords, type CheckWords } from "@/lib/check-words";
import { htmlLang, LANG_NAMES } from "@/lib/summary-view";
import { uiText, type UiText } from "@/lib/ui-text";
import { useReady } from "@/lib/use-ready";
import type { ErrorCode, Failure, Slip, View } from "@/lib/view";
import { Answered, AskForm, Mic, useAsk } from "./ask";
import { usePen } from "./use-pen";
import { useNarrator, useRecorder, type Track } from "./use-voice";

/** Their own language comes first, then Hindi and Marathi ahead of English. */
const inOrder = (langs: readonly CheckLang[], picked: CheckLang | null) => [...new Set([picked, "hi", "mr", "en", ...langs] as const)].filter((lang) => lang !== null);
const fill = (text: string, values: Record<string, number>) => text.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key]));

const agreementMarks = (view: View | null) => ({
  quotes: view?.quotes ?? [], understood: view?.understood ?? [], checkClause: view?.checkClause,
});

class Refused extends Error {
  constructor(readonly code: ErrorCode, readonly view?: View) {
    super(code);
  }
}

async function post<T>(path: string, body?: FormData | Record<string, unknown>): Promise<T> {
  const init: RequestInit = body instanceof FormData ? { body } : { headers: { "content-type": "application/json" }, body: JSON.stringify(body ?? {}) };
  const response = await fetch(`/api/v1${path}`, { method: "POST", ...init }).catch(() => null);
  if (!response) throw new Refused("server");
  const data = (await response.json().catch(() => ({ error: "server" }))) as T & Failure;
  if (!response.ok) throw new Refused(data.error ?? "server", data.view);
  return data;
}

/** "₹500", or a number and the word for rupees in any language that a check comes in. */
const AMOUNT = /(₹[\d,]+|\d[\d,]* (?:रुप|টাকা|રૂપિ|ರೂಪಾ|രൂപ|ଟଙ୍କା|ਰੁਪ|ரூபா|రూపా)[\p{L}\p{M}]*)/u;
/** Amounts stand out from the sentence around them. */
function Spoken({ text }: { text: string }) {
  return text.split(AMOUNT).map((part, i) => (i % 2 ? <b className="amount" key={i}>{part}</b> : part));
}

/** What they said, with the words that don't match the terms struck out. */
function Struck({ text, slips }: { text: string; slips: readonly Slip[] }) {
  return [0, ...slips.map(({ end }) => end)].map((from, i) => {
    const slip = slips[i];
    return <Fragment key={from}>{text.slice(from, slip?.start)}{slip && <s>{text.slice(slip.start, slip.end)}</s>}</Fragment>;
  });
}

interface Props {
  sitekey: string;
  docId: DocId;
  company: string;
  /** A made-up company, which has to be labelled as one. */
  isSample: boolean;
  questions: number;
  parent: string;
  isDemo: boolean;
  /** The languages that this document can be checked in. */
  langs: readonly CheckLang[];
  /** Picked on our own site before the check opened. Other websites never send one. */
  picked: CheckLang | null;
  /** The words for the first screen, in the picked language or English. */
  opening: CheckWords;
}

export function Widget({ sitekey, docId, company, isSample, questions, parent, isDemo, langs, picked, opening }: Props) {
  const [{ lang, words }, setSpeech] = useState<{ readonly lang: CheckLang; readonly words: CheckWords }>({ lang: picked ?? "en", words: opening });
  const [view, setView] = useState<View | null>(null);
  const [busy, setBusy] = useState(false);
  const ready = useReady();
  const [typing, setTyping] = useState(false);
  const [draft, setDraft] = useState("");
  const [byVoice, setByVoice] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [sound, setSound] = useState(true);
  const [ending, setEnding] = useState<"choose" | "think" | "help" | "agreed">("choose");
  /** The turn during which the question box was opened. A new step closes it. */
  const [askingAt, setAskingAt] = useState<number | null>(null);
  const [receipt, setReceipt] = useState<string | null>(null);
  const root = useRef<HTMLElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const { ui: t, ask: askWords, labels, errors } = words;
  const helpBody = isSample ? t.helpBody : t.helpReal.replace("{company}", company);

  const tell = useCallback((message: Record<string, unknown>) => {
    if (window.parent !== window) window.parent.postMessage({ source: "yaani", ...message }, parent);
  }, [parent]);
  const interrupt = useRef<(isOnPage: boolean) => void>(() => {});
  const pen = usePen(root, tell, parent, htmlLang(lang), useCallback((isOnPage: boolean) => interrupt.current(isOnPage), []));
  const player = useNarrator(pen.beat);
  // The person's own questions, from the answer box or after an interruption. Yaani answers, then goes back to what it was doing.
  const aside = useAsk({
    lang, errors, path: `/api/v1/sessions/${view?.id}/ask`, sound,
    onAnswer: ({ quotes }) => tell({ type: "quotes", quotes, understood: view?.understood ?? [] }),
  });
  /** They have used the microphone for a question here, so a tap may open it again. */
  const hasSpoken = useRef(false);
  const isLoud = useRef(sound);
  useEffect(() => { isLoud.current = sound; }, [sound]);
  const hush = () => { aside.stop(); player.stop(); };

  useEffect(() => {
    const observer = new ResizeObserver(() => tell({ type: "height", height: Math.ceil(root.current!.getBoundingClientRect().height) }));
    observer.observe(root.current!);
    return () => observer.disconnect();
  }, [tell]);
  // Runs before the first beat of the new step, so the old marks are gone by the time the pen sets off.
  useEffect(() => {
    pen.clear();
    tell({ type: "quotes", step: view !== null, ...agreementMarks(view) });
  }, [tell, view, pen.clear]);

  const tracks = (v: View, aloud: boolean): Track[] =>
    [...v.feedback, ...(v.prompt ? [v.prompt] : [])].map((line) => ({ line, url: aloud && line.clip ? `/api/v1/audio/${line.clip}?s=${v.id}` : null }));
  const show = useCallback((next: View) => {
    setView(next);
    setDraft("");
    aside.clear();
    // After React has shown the step, so the lines to mark are there.
    setTimeout(async () => {
      const wondered = next.verdict === "question" && next.status === "active" && next.heard;
      if (wondered && !(await aside.send(wondered.slice(0, 300)))) return;
      void player.play(tracks(next, isLoud.current));
    });
  }, [player, aside]);

  const refused = useCallback((error: unknown) => {
    const { code, view: latest } = error instanceof Refused ? error : new Refused("server");
    if (latest) setView(latest);
    if (code === "voice_unavailable" || code === "voice_paused") setTyping(true);
    if (code !== "old_turn") setNotice(code === "not_heard" ? t.notHeard : errors[code]);
    if (code === "not_found" || code === "not_passed") setView(null);
  }, [t, errors]);

  const send = useCallback(async (body: { text: string } | { action: string } | { audio: Blob }) => {
    if (!view || busy) return;
    aside.stop();
    player.stop();
    setBusy(true);
    setNotice(null);
    try {
      let payload: FormData | Record<string, unknown> = { turn: view.turn, ...body };
      if ("audio" in body) {
        payload = new FormData();
        payload.append("turn", String(view.turn));
        payload.append("audio", body.audio);
      }
      const next = await post<View>(`/sessions/${view.id}/answers`, payload);
      // "Yes, that's what I said" is about the answer on the screen, so it stays there.
      const isSame = "action" in body && body.action === "yes";
      setByVoice((was) => "audio" in body || (isSame && was));
      setEnding("choose");
      show(isSame ? { ...next, heard: view.heard, slips: view.slips } : next);
      heading.current?.focus({ preventScroll: true });
    } catch (error) {
      refused(error);
    } finally {
      setBusy(false);
    }
  }, [view, busy, player, aside, show, refused]);

  const blocked = useCallback(() => {
    setTyping(true);
    setNotice(labels.mic_unavailable);
  }, [labels]);
  const recorder = useRecorder(useCallback((audio: Blob) => void send({ audio }), [send]), blocked);
  function startAnswer() {
    setNotice(null);
    void recorder.start(() => setNotice(t.notHeard));
  }
  const ask = useRef<(question: string | Blob) => void>(() => {});
  const asker = useRecorder(useCallback((audio: Blob) => ask.current(audio), []), useCallback(() => { setWantsMic(false); aside.setNotice(errors.no_mic); }, [aside.setNotice, errors]));
  const isDrafting = useRef(false);
  /** A line was cut off, so there is something to go back to. */
  const isHeld = useRef(false);
  useEffect(() => { isHeld.current = player.playing === "paused"; }, [player.playing]);
  /** Set as soon as the microphone is asked for, which is a moment before it records. */
  const [wantsMic, setWantsMic] = useState(false);
  const panel = useRef<HTMLElement>(null);
  const isAsking = view !== null && askingAt === view.turn;
  // The character may have been tapped far below the box.
  useEffect(() => { if (isAsking) panel.current?.scrollIntoView({ block: "nearest" }); }, [isAsking]);
  // A new step closes the question box, so it must not go on recording behind it.
  const turn = view?.turn;
  useEffect(() => {
    isDrafting.current = false;
    setWantsMic(false);
    return () => asker.stop(false);
  }, [turn, asker.stop]);

  const quiet = player.playing !== "on";
  const hears = recorder.recording || asker.recording;
  const passed = view?.status === "passed";
  useEffect(() => {
    if (quiet) pen.face(hears ? "listening" : busy || aside.busy ? "thinking" : aside.speaking ? "talking" : passed ? "happy" : "idle", 0.5);
  }, [quiet, hears, busy, aside.busy, aside.speaking, passed, pen.face]);

  async function begin(chosen: CheckLang) {
    player.stop();
    player.unlock();
    setBusy(true);
    setNotice(null);
    setEnding("choose");
    let own = words;
    try {
      own = await checkWords(chosen);
      setSpeech({ lang: chosen, words: own });
      const first = await post<View>("/sessions", { sitekey, docId, lang: chosen, parent });
      aside.forget();
      setTyping(false);
      hasSpoken.current = false;
      setAskingAt(null);
      show(first);
      setReceipt(null);
    } catch (error) {
      setNotice(own.errors[error instanceof Refused ? error.code : "server"]);
    } finally {
      setBusy(false);
    }
  }

  async function agree() {
    if (!view || busy) return;
    player.stop();
    setBusy(true);
    try {
      const { token } = await post<{ token: string }>(`/sessions/${view.id}/agree`);
      setEnding("agreed");
      tell({ type: "token", token });
    } catch (error) {
      refused(error);
    } finally {
      setBusy(false);
    }
  }

  // Finished sessions have a receipt the person can keep.
  const finished = view && view.status !== "active" ? view.id : null;
  useEffect(() => {
    if (!finished) return;
    let current = true;
    void post<{ path: string }>(`/sessions/${finished}/receipt`).then(({ path }) => {
      if (current) setReceipt(path);
    }, () => {});
    return () => { current = false; };
  }, [finished]);

  function toggleSound() {
    if (sound && !aside.busy) hush();
    setSound(!sound);
  }

  if (!view) {
    interrupt.current = () => {};
    return (
      <main className="widget" ref={root} lang={htmlLang(lang)}>
        <header className="bar"><Mark /><Seat hidden={pen.hidden} /></header>
        <h1 className="ask">{t.title}{lang === "en" && <span lang="hi" className="second">{uiText.hi.title}</span>}</h1>
        <p className="body">{questions === 1 ? t.introOne : questions === 2 ? t.intro : fill(t.introMany, { n: questions })}</p>
        {notice && <p className="note" role="alert">{notice}</p>}
        <div className="langs" role="group" aria-label={t.choose}>
          {inOrder(langs, picked).map((code) => (
            <button key={code} lang={htmlLang(code)} className="lang" data-picked={code === picked || undefined} disabled={busy || !ready} onClick={() => void begin(code)}>{LANG_NAMES[code]}</button>
          ))}
        </div>
        <p className="fine">{labels.audio_notice}</p>
      </main>
    );
  }

  const isOver = view.status !== "active";
  const asksAmount = view.feedback.some(line => line.clip === "just_amount");
  const asking = isAsking;
  /** Yaani stops mid-sentence and turns to the person. The same line goes on from there after the answer. */
  function openAsk() {
    if (busy) return;
    recorder.stop(false);
    aside.stop();
    aside.unlock();
    if (player.playing === "on") player.pause(true);
    pen.attend();
    setAskingAt(view!.turn);
  }
  function listen() {
    aside.stop();
    aside.unlock();
    aside.setNotice(null);
    hasSpoken.current = true;
    setWantsMic(true);
    void asker.start();
  }
  interrupt.current = (isOnPage) => {
    if (busy || wantsMic || recorder.recording || ending === "agreed") return;
    // A tap on the website's page reaches us through that page, so it may not be a person's. It never opens the microphone first.
    const canListen = !typing && (!isOnPage || hasSpoken.current);
    // The answer box already tells a question from an answer, so a tap there takes either.
    if (view.input === "answer") {
      hush();
      aside.unlock();
      pen.attend();
      if (canListen) startAnswer();
      return;
    }
    openAsk();
    if (canListen) listen();
  };
  function carryOn() {
    setWantsMic(false);
    asker.stop(false);
    aside.stop();
    setAskingAt(null);
    isDrafting.current = false;
    pen.clear();
    tell({ type: "quotes", ...agreementMarks(view) });
    heading.current?.focus({ preventScroll: true });
    player.carryOn();
  }
  ask.current = async (question) => {
    setWantsMic(false);
    asker.stop(false);
    const end = await aside.send(question);
    // If nothing was said aloud they are still reading, and a button carries on instead.
    if (end === "spoken" && !isDrafting.current && isHeld.current) carryOn();
  };
  const askLink = !asking && <button onClick={openAsk}>{askWords.open}</button>;
  const question = view.prompt;
  const isAside = aside.busy || aside.asked !== null || aside.notice !== null;
  const hasPoints = [...view.feedback, ...(question ? [question] : [])].some(({ points }) => points.length > 0);
  return (
    <main className="widget" ref={root} lang={htmlLang(lang)} data-step={view.step.kind}>
      <header className="bar">
        <Mark /><Seat hidden={pen.hidden} label={askWords.interrupt} onTap={() => interrupt.current(false)} />
        <span className="steps" role="img" aria-label={fill(t.step, { n: view.step.index + 1, total: view.step.total })}>
          {Array.from({ length: view.step.total }, (_, i) => <i key={i} data-on={i < view.step.index || view.status === "passed" || undefined} data-now={(!isOver && i === view.step.index) || undefined} />)}
        </span>
        <button className="icon" onClick={toggleSound} aria-pressed={!sound} aria-label={sound ? t.mute : t.unmute} title={sound ? t.mute : t.unmute}><Speaker on={sound} live={player.playing === "on"} /></button>
      </header>

      {view.input === "continue" && !pen.hidden && !asking && !isAside && <p className="fine">{askWords.tap}</p>}
      {(asking || isAside) && (
        <section className="asking" ref={panel} aria-label={askWords.label}>
          {asking && (
            <AskForm
              t={askWords} busy={aside.busy} onDraft={(isDraft) => { isDrafting.current = isDraft; }}
              onAsk={(question) => { aside.unlock(); ask.current(question); }}
              mic={{ on: wantsMic, meter: asker.meter, toggle: () => { if (wantsMic) asker.stop(); else listen(); } }}
            />
          )}
          <Answered t={askWords} busy={aside.busy} asked={aside.asked} notice={aside.notice} />
          {asking && !wantsMic && <button className="plain" onClick={carryOn}>{askWords.carry_on}</button>}
          {asking && <p className="fine">{askWords.limits}</p>}
        </section>
      )}

      <div className="stage" key={view.turn} aria-live="polite">
        {view.heard && !aside.asked && <p className="heard"><span>{byVoice ? t.heard : t.typed}</span> <Struck text={view.heard} slips={view.verdict === "wrong" ? view.slips : []} /></p>}
        {!isOver && view.feedback.length > 0 && (
          <div className="reply" data-verdict={view.verdict}>
            {view.verdict === "correct" && <Tick />}
            <p>
              {view.estimateHint && <span className="estimate">{view.estimateHint} </span>}
              {view.feedback.map((line, i) => <span key={i}><Spoken text={line.text} /> </span>)}
            </p>
          </div>
        )}

        {isOver ? (
          <Ending view={view} t={t} heading={heading}>
            {view.status === "needs_help" && (
              <button className="primary" disabled={busy} onClick={() => void begin(lang)}>{t.retryCheck}</button>
            )}
          </Ending>
        ) : view.reveal ? (
          <>
            <h1 className="label" ref={heading} tabIndex={-1}>{view.step.label}</h1>
            <dl className="reveal" data-right={view.reveal.right || undefined}>
              {view.reveal.guess && <div className="guess"><dt>{t.guessed}</dt><dd><s>{view.reveal.guess}</s></dd></div>}
              <div className="truth"><dt>{view.reveal.right ? t.right : t.actual}</dt><dd><mark>{view.reveal.truth}</mark></dd></div>
            </dl>
            <p className="body"><Spoken text={question!.text} /></p>
          </>
        ) : (
          <>
            <p className="label">{isAside && view.input === "answer" ? askWords.again : view.step.label}</p>
            <h1 className="ask" ref={heading} tabIndex={-1}><Spoken text={question!.text} /></h1>
          </>
        )}

        {view.quotes.length > 0 && !isOver && (
          <figure className="quote" data-note={(!pen.termsVisible && !pen.hidden && hasPoints) || undefined}>
            <figcaption>{t.from}</figcaption>
            {view.quotes.map((quote) => <blockquote key={quote} lang="en"><mark>{quote}</mark></blockquote>)}
          </figure>
        )}
      </div>

      {notice && <p className="note" role="alert">{notice}</p>}
      {player.isSilent && sound && !notice && !isOver && <p className="note" role="status">{t.silent}</p>}
      {view.offerHelp && !isOver && <p className="note">{t.offer}</p>}

      {!isOver && (
        <footer className="dock">
          {view.input === "continue" && <button className="primary" disabled={busy} onClick={() => void send({ action: "continue" })}>{t.next}</button>}
          {view.input === "confirm" && (
            <div className="pair">
              <button className="primary" disabled={busy} onClick={() => void send({ action: "yes" })}>{t.yes}</button>
              <button className="plain" disabled={busy} onClick={() => void send({ action: "no" })}>{t.no}</button>
            </div>
          )}
          {view.shortfall && (
            <dl className="shortfall" id="shortfall">
              <div><dt>{view.shortfall.course}</dt><dd>{view.shortfall.needed}</dd></div>
              <div><dt>{view.shortfall.deposit}</dt><dd>{view.shortfall.arrives}</dd></div>
            </dl>
          )}
          {view.input === "answer" && (typing ? (
            <TypeBox describedBy={view.shortfall ? "shortfall" : undefined} key={asksAmount ? "amount" : "reply"} asksAmount={asksAmount} t={t} busy={busy} value={draft}
              onChange={setDraft} onSend={() => { player.unlock(); aside.unlock(); void send({ text: draft }); }} />
          ) : (
            <button
              className="mic" aria-describedby={view.shortfall ? "shortfall" : undefined} ref={recorder.meter} disabled={busy} data-live={recorder.recording || undefined}
              onClick={() => { hush(); aside.unlock(); hasSpoken.current = true; if (recorder.recording) recorder.stop(); else startAnswer(); }}
            >
              <span className="disc"><Mic /></span>
              <span role="status">{busy ? `${t.checking}…` : recorder.recording ? t.listening : t.answer}</span>
            </button>
          ))}
          {view.input === "answer" && !recorder.recording && !(typing && asksAmount) &&
            <p className="fine">{view.step.kind === "guess" && `${t.guessHint} `}{askWords.hint}</p>}
          <div className="links">
            {view.input === "answer" && <button onClick={() => { recorder.stop(false); setNotice(null); setTyping(!typing); }}>{typing ? t.speak : t.type}</button>}
            {asking ? null : player.playing === "off"
              ? <button onClick={() => {
                  recorder.stop(false); // Never send Yaani's own voice as the person's answer.
                  setAskingAt(null);
                  aside.stop();
                  player.unlock();
                  pen.clear();
                  tell({ type: "quotes", ...agreementMarks(view), quotes: aside.asked?.quotes ?? view.quotes });
                  void player.play(tracks(view, sound));
                }}>{t.replay}</button>
              : <button onClick={() => player.pause(player.playing === "on")}>{player.playing === "on" ? t.pause : t.resume}</button>}
            {view.input === "continue" && askLink}
            <button onClick={() => pen.hide(!pen.hidden)}>{pen.hidden ? t.showPen : t.hidePen}</button>
            {(view.step.kind === "check" || view.step.kind === "guess") && <button onClick={() => setEnding(ending === "help" ? "choose" : "help")}>{labels.talk_to_person}</button>}
          </div>
          {ending === "help" && <p className="note">{helpBody}</p>}
        </footer>
      )}

      {isOver && (
        <footer className="dock">
          {ending === "agreed" ? <p className="note" role="status">{isDemo ? t.demo : `${t.agreed}…`}</p> : (
            <div className="choices">
              {view.status === "passed" && <button className="plain" disabled={busy} onClick={() => void agree()}>{labels.agree}</button>}
              <button className="plain" onClick={() => { setEnding("think"); tell({ type: "think" }); }}>{labels.think}</button>
              <button className="plain" onClick={() => setEnding("help")}>{labels.talk_to_person}</button>
            </div>
          )}
          {ending === "think" && <p className="note" role="status">{t.think}</p>}
          {ending === "help" && <p className="note" role="status">{helpBody}</p>}
          <div className="links">
            {ending !== "agreed" && askLink}
            {receipt && <a href={receipt} target="_blank" rel="noopener">{t.receipt}</a>}
            <button onClick={() => { player.stop(); setAskingAt(null); setView(null); }}>{t.restart}</button>
          </div>
        </footer>
      )}
      <p className="fine">{company}{isSample && `. ${labels.fictional}`}</p>
    </main>
  );
}

function Ending({ view, t, heading, children }: { children: ReactNode; view: View; t: UiText; heading: React.RefObject<HTMLHeadingElement | null> }) {
  const passed = view.status === "passed";
  return (
    <>
      <h1 className="ask" ref={heading} tabIndex={-1}>{passed ? t.passed : t.help}</h1>
      <p className="body"><Spoken text={passed ? view.result!.headline : view.feedback.map(({ text }) => text).join(" ")} /></p>
      {children}
      <dl className="facts">
        {view.result!.facts.map(({ id, label, value }, i) => <div key={id} data-main={i === 0 || undefined}><dt>{label}</dt><dd>{value}</dd></div>)}
      </dl>
    </>
  );
}

function TypeBox({ t, busy, value, asksAmount, describedBy, onChange, onSend }: {
  describedBy: string | undefined;
  t: UiText; busy: boolean; value: string; asksAmount: boolean;
  onChange: (value: string) => void; onSend: () => void;
}): ReactNode {
  const [words, setWords] = useState(false);
  const digits = asksAmount && !words;
  function submit(event: FormEvent) {
    event.preventDefault();
    if (value.trim()) onSend();
  }
  return (
    <>
      <form className="type" onSubmit={submit}>
        <input aria-describedby={describedBy} key={digits ? "digits" : "words"} inputMode={digits ? "decimal" : "text"}
          aria-label={digits ? t.amountHint : t.placeholder} placeholder={digits ? t.amountHint : t.typeHint}
          value={value} onChange={event => onChange(event.target.value)} maxLength={300} autoComplete="off" autoFocus enterKeyHint="send" />
        <button className="primary" disabled={busy || !value.trim()}>{busy ? `${t.checking}…` : t.send}</button>
      </form>
      {asksAmount && <div className="links">
        <button type="button" className="switch-input" disabled={busy} onClick={() => setWords(!words)}>
          {digits ? t.useWords : t.useDigits}
        </button>
      </div>}
    </>
  );
}

/** Where the pen sits when it is not pointing at something. */
function Seat({ hidden, label, onTap }: { hidden: boolean; label?: string; onTap?: () => void }) {
  if (!onTap) return <span className="seat" data-seat hidden={hidden} aria-hidden="true" />;
  return <button type="button" className="seat" data-seat hidden={hidden} aria-label={label} title={label} onClick={onTap} />;
}
const Mark = () => <span className="wordmark" aria-label="Yaani"><mark>yaani</mark></span>;
const Tick = () => <svg className="tick" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13l5 5L20 6" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>;
const Speaker = ({ on, live }: { on: boolean; live: boolean }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" data-live={live || undefined}>
    <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor" />
    {on ? <path d="M15 9a4 4 0 0 1 0 6M17.5 6.5a8 8 0 0 1 0 11" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /> : <path d="M16 9.5l5 5M21 9.5l-5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />}
  </svg>
);
