"use client";
import {Save} from "../savings/save";
import {Actions} from "../offers/actions";
import {Simulator} from "../offers/simulator";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { compareText } from "@/lib/compare-text";
import { extractLoan } from "@/lib/loan-extract";
import { readLoanInput } from "@/lib/loan-input";
import { paperText, readPage } from "@/lib/loan-paper";
import { initialFollowUp, reportText, type ReportData } from "@/lib/loan-report";
import { loanText, money, type LoanText } from "@/lib/loan-text";
import { SAME_RATE, type LoanRefused, type PricedLoan } from "@/lib/loan-view";
import { savedLang, saveLang } from "@/lib/saved-lang";
import type { SummaryLang } from "@/lib/summary-view";
import { errorText } from "@/lib/ui-text";
import { useReady } from "@/lib/use-ready";
import type { ErrorCode } from "@/lib/view";
import { ListenButton, Message, ToolHeader, useReader } from "../tool";
import { LoanPractice } from "./practice";
import { LoanReport } from "./report";

const REQUIRED = ["borrowed", "received", "instalment", "months"] as const;
const FIELDS = [...REQUIRED, "told", "listed"] as const;
type Field = (typeof FIELDS)[number];
type Values = Record<Field, string>;
const OPTIONAL: ReadonlySet<Field> = new Set(["told", "listed"]);
const EMPTY: Values = { borrowed: "", received: "", instalment: "", months: "", told: "", listed: "" };
const SAMPLE: Values = { borrowed: "1,00,000", received: "95,500", instalment: "9,333", months: "12", told: "12", listed: "2,500" };

type Entered = ReportData["entered"];
const format = (value: number) => value.toLocaleString("en-IN", { maximumFractionDigits: 20 });

function fromPaper(paper: string) {
  const suggestions = extractLoan(paper);
  const values = { ...EMPTY };
  for (const field of REQUIRED) {
    const suggestion = suggestions[field];
    if (suggestion) values[field] = format(suggestion.value);
  }
  return { paper, suggestions, values, isSample: false };
}

interface LoanProps {
  initialPaper?: string;
  initialLang?: SummaryLang;
  onBack?: () => void;
}

export function LoanCostPage({ initialPaper = "", initialLang, onBack }: LoanProps) {
  const [lang, setLang] = useState<SummaryLang>(initialLang ?? "en");
  const [draft, setDraft] = useState(() => fromPaper(initialPaper));
  const { paper, suggestions, values, isSample } = draft;
  const [confirmed, setConfirmed] = useState(false);
  const [fileError, setFileError] = useState<ErrorCode | null>(null);
  const tracker = useState(initialFollowUp);
  const [bad, setBad] = useState<ReadonlySet<Field>>(new Set());
  const [busy, setBusy] = useState<"reading" | "pricing" | null>(null);
  const [notice, setNotice] = useState<{ problem: LoanRefused["problem"] } | { code: ErrorCode } | null>(null);
  const [done, setDone] = useState<{ priced: PricedLoan; entered: Entered } | null>(null);
  const upload = useRef<AbortController | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const isReady = useReady();
  const t = loanText[lang];
  const doc = paperText[lang];
  const hasPaper = !!paper.trim();

  useEffect(() => () => upload.current?.abort(), []);
  useEffect(() => { if (!initialLang) setLang(savedLang()); }, [initialLang]);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  useEffect(() => { if (done || onBack) heading.current?.focus(); }, [done, onBack]);

  function reset(next: typeof draft) {
    setDraft(next);
    setBad(new Set());
    setConfirmed(false);
    setNotice(null);
    setFileError(null);
    tracker[1](initialFollowUp);
  }

  async function addFiles(files: File[]) {
    if (!files.length) return;
    if (isSample) reset(fromPaper(""));
    setConfirmed(false);
    setBusy("reading");
    setFileError(null);
    const controller = new AbortController();
    upload.current = controller;
    const pages: string[] = [];
    for (const file of files) {
      const reply = await readPage(file, controller.signal);
      if (controller.signal.aborted) return;
      if ("error" in reply) {
        setFileError(reply.error);
        setBusy(null);
        return;
      }
      pages.push(reply.text);
    }
    reset(fromPaper([paper, ...pages].filter(Boolean).join("\n")));
    setBusy(null);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (busy || (hasPaper && !confirmed)) return;
    const entered = Object.fromEntries(FIELDS.map((field) => [field, readLoanInput(values[field], lang, field)])) as Record<Field, number | null>;
    const wrong = FIELDS.filter((field) => entered[field] === null && !(OPTIONAL.has(field) && !values[field].trim()));
    setBad(new Set(wrong));
    if (wrong[0]) return document.getElementById(wrong[0])?.focus();
    // Keep confirmed figures independent of number words in the original language.
    const normalized = { ...EMPTY };
    for (const field of FIELDS) {
      const value = entered[field];
      if (value !== null) normalized[field] = format(value);
    }
    setDraft({ ...draft, values: normalized });
    void price(lang, entered as Entered);
  }

  async function price(as: SummaryLang, entered: Entered) {
    setBusy("pricing");
    setDone(null);
    setNotice(null);
    const response = await fetch("/api/v1/loan", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ lang: as, ...entered }) }).catch(() => null);
    const reply = (await response?.json().catch(() => null)) as PricedLoan | LoanRefused | { error: ErrorCode } | null | undefined;
    setBusy(null);
    if (!reply || "error" in reply || "problem" in reply) {
      return setNotice(!reply ? { code: "server" } : "error" in reply ? { code: reply.error } : reply);
    }
    setDone({ priced: reply, entered });
  }
  function choose(next: SummaryLang) {
    setLang(next);
    if (!onBack) saveLang(next);
    if (done) void price(next, done.entered);
    else setConfirmed(false);
  }

  const sources: ReportData["sources"] = {};
  for (const field of REQUIRED) {
    const match = suggestions[field];
    if (match && match.value === (done ? done.entered[field] : readLoanInput(values[field], lang, field))) sources[field] = match.line;
  }

  return (
    <div className="tool" lang={lang}>
      <ToolHeader lang={lang} label={t.language} disabled={!isReady || !!busy} onChoose={choose} />
      <main className="site">
        {onBack && <button className="link" onClick={onBack}>{doc.back}</button>}
        {done ? (
          <Result key={lang} t={t} lang={lang} {...done} heading={heading} isSample={isSample} sources={sources} tracker={tracker}
            onEdit={() => { setDone(null); setConfirmed(false); requestAnimationFrame(() => heading.current?.focus()); }} />
        ) : busy === "pricing" ? (
          <p role="status">{t.working}</p>
        ) : (
          <>
            <h1 ref={heading} tabIndex={-1}>{t.title}</h1>
            <p className="lead">{t.lead}</p>
            <a href="/offers">{lang==="en"?"Compare two offers":lang==="hi"?"दो प्रस्तावों की तुलना करें":"दोन पर्यायांची तुलना करा"}</a>
            <a href="/learn#fee">{lang === "en" ? "How a fee changes your payout" : lang === "hi" ? "फ़ीस से मिलने वाली रकम कैसे बदलती है" : "फीमुळे मिळणारी रक्कम कशी बदलते"}</a>
            <section className="loan-paper">
              <label htmlFor="loan-paper">{doc.paper}</label>
              <p className="fine" id="loan-privacy">{doc.privacy}</p>
              <textarea id="loan-paper" aria-describedby="loan-privacy" rows={4} value={paper} disabled={!!busy}
                autoComplete="off" spellCheck={false} onChange={(event) => reset(fromPaper(event.target.value))} />
              <div className="tools">
                <label className="plain pick" data-off={!isReady || !!busy || undefined}>
                  <input type="file" aria-label={compareText[lang].add} accept="image/*,application/pdf" multiple disabled={!isReady || !!busy} onChange={(event) => {
                    void addFiles([...(event.target.files ?? [])]);
                    event.target.value = "";
                  }} />
                  <span role="status">{busy === "reading" ? compareText[lang].reading : compareText[lang].add}</span>
                </label>
                {hasPaper || isSample
                  ? <button className="link" disabled={!!busy} onClick={() => reset(fromPaper(""))}>{doc.clear}</button>
                  : <button className="link" disabled={!isReady || !!busy} onClick={() => reset({ ...fromPaper(""), values: SAMPLE, isSample: true })}>{t.sample}</button>}
              </div>
              {fileError && <p className="note" role="alert">{compareText[lang].errors[fileError] ?? errorText[lang][fileError]} {doc.fallback}</p>}
              {hasPaper && <p role="status">{Object.keys(suggestions).length ? doc.review : doc.manual}</p>}
              {isSample && <p className="fine">{t.sampleNote}</p>}
            </section>
            <form className="numbers" noValidate onSubmit={submit}>
              {FIELDS.map((field) => {
                const [label, hint] = t.fields[field] as [string, string];
                const about = bad.has(field) ? t.unread : hint;
                const source = field !== "told" && field !== "listed" && sources[field];
                const description = [source && `${field}-line`, about && `${field}-hint`].filter(Boolean).join(" ");
                return (
                  <div key={field}>
                    <label htmlFor={field}>{label}</label>
                    <input
                      id={field} disabled={!!busy} inputMode="decimal" autoComplete="off" value={values[field]} maxLength={40}
                      aria-invalid={bad.has(field) || undefined} aria-describedby={description || undefined}
                      onChange={(event) => reset({ ...draft, values: { ...values, [field]: event.target.value } })}
                      onBlur={() => {
                        const value = readLoanInput(values[field], lang, field);
                        if (value !== null && field !== "told" && field !== "months") setDraft({ ...draft, values: { ...values, [field]: format(value) } });
                      }}
                    />
                    {source && <blockquote id={`${field}-line`} className="loan-line" lang="und"><mark>{source}</mark></blockquote>}
                    {about && <p className={bad.has(field) ? "wrong" : "fine"} id={`${field}-hint`}>{about}</p>}
                  </div>
                );
              })}
              {hasPaper && <label className="all loan-confirm">
                <input type="checkbox" checked={confirmed} disabled={!!busy} onChange={(event) => setConfirmed(event.target.checked)} />
                {doc.confirm}
              </label>}
              {notice && <p className="note all" role="alert">{"problem" in notice ? t.problems[notice.problem] : errorText[lang][notice.code]}</p>}
              <button className="primary go" disabled={!isReady || !!busy || (hasPaper && !confirmed)}>{t.work}</button>
            </form>
          </>
        )}
        <footer className="small">
          {done && <p>{t.checked}</p>}
          <p>{t.privacy}</p>
        </footer>
      </main>
    </div>
  );
}

interface ResultProps extends Omit<ReportData, "letter"> {
  tracker: React.ComponentProps<typeof LoanReport>["tracker"];
  t: LoanText;
  heading: React.RefObject<HTMLHeadingElement | null>;
  onEdit: () => void;
}

function Result({ t, lang, priced, entered, heading, isSample, sources, tracker, onEdit }: ResultProps) {
  const { cost, lines } = priced;
  const { now, voiceDown, quiet, toggle } = useReader(lines, lang);
  const { told } = entered;
  const title = told === null ? t.more.no : cost.rate > told + SAME_RATE ? t.more.yes : t.more.same;
  const [before, after = ""] = title.replace("{told}", String(told)).split("{rate}%");
  const letter = [
    t.letter.start,
    [t.letter.facts(money(entered.borrowed), money(entered.received), money(entered.instalment), entered.months, String(cost.rate)), ...(told !== null && cost.rate > told + SAME_RATE ? [t.letter.told(String(told))] : [])].join(" "),
    ...(cost.unlisted ? [t.letter.unlisted(money(cost.unlisted))] : []),
    t.letter.send,
    t.letter.end,
  ].join("\n\n");
  return (
    <section className="results">
      <h1 ref={heading} tabIndex={-1}>{before}<mark>{cost.rate}%</mark>{after}</h1>
      <p className="fine">{t.rateNote}{isSample && ` ${t.sampleNote}`}</p>
      <div className="tools">
        <ListenButton isOn={now !== null} onClick={toggle} listen={t.listen} stop={t.stop} />
        <button className="link" onClick={() => { quiet(); onEdit(); }}>{t.edit}</button>
      </div>
      {voiceDown && <p className="note" role="status">{t.voiceDown}</p>}
      <div className="split">
        <dl className="facts" aria-label={t.sum}>
          <div><dt>{t.rows.paid}</dt><dd>{money(cost.paid)}</dd></div>
          <div><dt>{t.rows.received}</dt><dd>− {money(entered.received)}</dd></div>
          <div data-main><dt>{t.rows.cost}</dt><dd>{money(cost.cost)}</dd></div>
        </dl>
        <ul className="reasons">
          {lines.map((line, i) => <li key={line.signature} data-now={i === now || undefined}><h2>{line.title}</h2><p>{line.text}</p></li>)}
        </ul>
      </div>
      {Object.keys(sources).length > 0 && <section className="next">
        <h2>{reportText[lang].source}</h2>
        {REQUIRED.map((field) => sources[field] && <div key={field}>
          <p className="fine">{t.fields[field][0]}</p>
          <blockquote className="loan-line" lang="und"><mark>{sources[field]}</mark></blockquote>
        </div>)}
      </section>}
      <Simulator loan={{borrowed:entered.borrowed,received:entered.received,months:entered.months,instalment:entered.instalment}} lang={lang}/>
      <LoanPractice lang={lang} {...entered} />
      <Message title={cost.unlisted ? t.askRefund : t.ask} sub={t.askSub} text={letter} copy={t.copy} copied={t.copied} lang={lang} />
      {!isSample&&cost.cut>0&&<Save amount={cost.cut} kind="charge" lang={lang}/>}
      <Actions lang={lang} sample={isSample} loan={{borrowed:entered.borrowed,received:entered.received,months:entered.months,instalment:entered.instalment}}/>
      <LoanReport {...{ lang, priced, entered, letter, isSample, sources, tracker }} />
      <section className="next">
        <h2>{t.next}</h2>
        <p>{t.nextSub}</p>
        <p>{t.help}</p>
        <p><a href="https://cms.rbi.org.in" target="_blank" rel="noreferrer">{t.portal}</a></p>
      </section>
    </section>
  );
}
