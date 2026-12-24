"use client";

import { readAmounts } from "@yaani/core";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { loanText, money, type LoanText } from "@/lib/loan-text";
import { SAME_RATE, type LoanRefused, type PricedLoan } from "@/lib/loan-view";
import { savedLang, saveLang } from "@/lib/saved-lang";
import type { SummaryLang } from "@/lib/summary-view";
import { errorText } from "@/lib/ui-text";
import { useReady } from "@/lib/use-ready";
import type { ErrorCode } from "@/lib/view";
import { ListenButton, Message, ToolHeader, useReader } from "../tool";

const FIELDS = ["borrowed", "received", "instalment", "months", "told", "listed"] as const;
type Field = (typeof FIELDS)[number];
type Values = Record<Field, string>;
const OPTIONAL: ReadonlySet<Field> = new Set(["told", "listed"]);
const EMPTY: Values = { borrowed: "", received: "", instalment: "", months: "", told: "", listed: "" };
const SAMPLE: Values = { borrowed: "1,00,000", received: "95,500", instalment: "9,333", months: "12", told: "12", listed: "2,500" };

/** Reads "1 lakh" and "₹50,000" alike. Null unless there is exactly one clear number. */
function read(text: string, lang: SummaryLang): number | null {
  const plain = text.replace(/[₹,\s%]/g, "");
  if (/^\d+(?:\.\d+)?$/.test(plain)) return Number(plain);
  const [only, ...others] = readAmounts(text, lang);
  return only && others.length === 0 && !only.unreadable ? only.value : null;
}

type Entered = { borrowed: number; received: number; instalment: number; months: number; told: number | null; listed: number | null };

export function LoanCostPage() {
  const [lang, setLang] = useState<SummaryLang>("en");
  const [values, setValues] = useState<Values>(EMPTY);
  const [bad, setBad] = useState<ReadonlySet<Field>>(new Set());
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ problem: LoanRefused["problem"] } | { code: ErrorCode } | null>(null);
  const [done, setDone] = useState<{ priced: PricedLoan; entered: Entered } | null>(null);
  const run = useRef(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const isReady = useReady();
  const t = loanText[lang];
  const isSample = FIELDS.every((field) => values[field] === SAMPLE[field]);

  useEffect(() => { setLang(savedLang()); }, []);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  useEffect(() => { if (done) heading.current?.focus(); }, [done]);

  async function work(as: SummaryLang) {
    const entered = Object.fromEntries(FIELDS.map((field) => [field, read(values[field], as)])) as Record<Field, number | null>;
    const wrong = FIELDS.filter((field) => entered[field] === null && !(OPTIONAL.has(field) && !values[field].trim()));
    setBad(new Set(wrong));
    if (wrong[0]) return document.getElementById(wrong[0])?.focus();
    const mine = ++run.current;
    setBusy(true);
    setNotice(null);
    const response = await fetch("/api/v1/loan", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ lang: as, ...entered }) }).catch(() => null);
    const reply = (await response?.json().catch(() => null)) as PricedLoan | LoanRefused | { error: ErrorCode } | null | undefined;
    if (run.current !== mine) return;
    setBusy(false);
    // After a change of language, an old result must not stay under the new words.
    if (!reply || "error" in reply || "problem" in reply) {
      setDone(null);
      return setNotice(!reply ? { code: "server" } : "error" in reply ? { code: reply.error } : reply);
    }
    setDone({ priced: reply, entered: entered as Entered });
  }
  function choose(next: SummaryLang) {
    setLang(next);
    saveLang(next);
    if (done) void work(next);
  }

  return (
    <div className="tool" lang={lang}>
      <ToolHeader lang={lang} label={t.language} disabled={!isReady} onChoose={choose} />
      <main className="site">
        {done ? (
          <Result key={lang} t={t} lang={lang} {...done} heading={heading} isSample={isSample} onEdit={() => { run.current++; setDone(null); }} />
        ) : (
          <>
            <h1>{t.title}</h1>
            <p className="lead">{t.lead}</p>
            <button className="link" disabled={!isReady} onClick={() => { setValues(SAMPLE); setBad(new Set()); setNotice(null); }}>{t.sample}</button>
            <form className="numbers" noValidate onSubmit={(event: FormEvent) => { event.preventDefault(); void work(lang); }}>
              {FIELDS.map((field) => {
                const [label, hint] = t.fields[field] as [string, string];
                const about = bad.has(field) ? t.unread : hint;
                return (
                  <div key={field}>
                    <label htmlFor={field}>{label}</label>
                    <input
                      id={field} inputMode="decimal" autoComplete="off" value={values[field]} maxLength={40}
                      aria-invalid={bad.has(field) || undefined} aria-describedby={about ? `${field}-hint` : undefined}
                      onChange={(event) => setValues({ ...values, [field]: event.target.value })}
                      onBlur={() => {
                        const value = read(values[field], lang);
                        if (value !== null && field !== "told" && field !== "months") setValues((all) => ({ ...all, [field]: value.toLocaleString("en-IN") }));
                      }}
                    />
                    {about && <p className={bad.has(field) ? "wrong" : "fine"} id={`${field}-hint`}>{about}</p>}
                  </div>
                );
              })}
              {isSample && <p className="fine all">{t.sampleNote}</p>}
              {notice && <p className="note all" role="alert">{"problem" in notice ? t.problems[notice.problem] : errorText[lang][notice.code]}</p>}
              <button className="primary go" disabled={!isReady || busy}>{busy ? t.working : t.work}</button>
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

interface ResultProps {
  t: LoanText;
  lang: SummaryLang;
  priced: PricedLoan;
  entered: Entered;
  heading: React.RefObject<HTMLHeadingElement | null>;
  isSample: boolean;
  onEdit: () => void;
}

function Result({ t, lang, priced: { cost, lines }, entered, heading, isSample, onEdit }: ResultProps) {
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
      <Message title={cost.unlisted ? t.askRefund : t.ask} sub={t.askSub} text={letter} copy={t.copy} copied={t.copied} />
      <section className="next">
        <h2>{t.next}</h2>
        <p>{t.nextSub}</p>
        <p>{t.help}</p>
        <p><a href="https://cms.rbi.org.in" target="_blank" rel="noreferrer">{t.portal}</a></p>
      </section>
    </section>
  );
}
