"use client";
import { Save } from "../savings/save";
import { Actions } from "../offers/actions";
import { Conversation } from "../lens/conversation";
import { Simulator } from "../offers/simulator";
import { useEffect, useState, useRef } from "react";
import { extractLoan } from "@/lib/loan-extract";
import { readLoanInput } from "@/lib/loan-input";
import { readPage, paperText } from "@/lib/loan-paper";
import { loanText, money } from "@/lib/loan-text";
import { errorText } from "@/lib/ui-text";
import { savedLang, saveLang } from "@/lib/saved-lang";
import type { SummaryLang } from "@/lib/summary-view";
import type { Comparison } from "@/lib/offers";
import { compareText } from "@/lib/compare-text";
import { FilePick, ToolHeader, useReader, ListenButton } from "../tool";

const keys = ["borrowed", "received", "instalment", "months"] as const;
const ids = ["a", "b"] as const;
const samples = [
  "Loan amount: ₹80,000\nNet disbursed amount: ₹76,400\nEMI: ₹5,258\nTerm: 18 months\nLate charge: ₹500 per missed instalment.",
  "Loan amount: ₹80,000\nNet disbursed amount: ₹76,400\nEMI: ₹4,200\nTerm: 24 months",
];
function draft(text = "", sample = false) {
  const matches = extractLoan(text);
  return { text, sample, matches, values: Object.fromEntries(keys.map((k) => [k, String(matches[k]?.value ?? "")])) };
}
const example = () => ({ a: draft(samples[0], true), b: draft(samples[1], true) });
export type Draft = ReturnType<typeof draft>;
export function evidence(d: Draft, k: (typeof keys)[number], lang: SummaryLang) {
  const hit = d.matches[k];
  return hit && readLoanInput(d.values[k] ?? "", lang, k) === hit.value ? hit.line : null;
}
export function Offers() {
  const [lang, setLang] = useState<SummaryLang>("en");
  const [data, set] = useState({ a: draft(), b: draft() });
  const [checked, confirm] = useState(false),
    [busy, wait] = useState(false),
    [reading, read] = useState<(typeof ids)[number] | null>(null),
    [error, warn] = useState("");
  const [result, show] = useState<Comparison | null>(null);
  const focus = useRef<HTMLHeadingElement>(null);
  const revision = useRef<HTMLTextAreaElement>(null);
  const t = loanText[lang],
    p = paperText[lang];
  const tr = (en: string, hi: string, mr: string) => ({ en, hi, mr })[lang];
  const reader = useReader(result ? [result.summary, result.a.voice, result.b.voice] : [], lang);
  useEffect(() => {
    setLang(savedLang());
    if (new URLSearchParams(window.location.search).get("sample") === "1") set(example());
  }, []);
  useEffect(() => {
    if (result) focus.current?.focus();
  }, [result]);
  function edit(next: typeof data) {
    reader.quiet();
    show(null);
    set(next);
    confirm(false);
    warn("");
  }
  function revise(original: Draft) {
    edit({ a: original, b: draft() });
    requestAnimationFrame(() => revision.current?.focus());
  }
  async function compare() {
    if (!checked || busy) return;
    wait(true);
    warn("");
    const values = (d: Draft) => Object.fromEntries(keys.map((k) => [k, readLoanInput(d.values[k] ?? "", lang, k)]));
    try {
      const r = await fetch("/api/v1/offers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ a: values(data.a), b: values(data.b), lang }),
      });
      if (r.ok) show(await r.json());
      else
        warn(
          r.status === 400
            ? tr(
                "Check both offers. Use positive figures, whole months and repayment at least equal to money received.",
                "दोनों प्रस्तावों की रकम और पूरे महीने जाँचें।",
                "दोन्हींच्या रकमा आणि पूर्ण महिने तपासा.",
              )
            : errorText[lang].server,
        );
    } catch {
      warn(errorText[lang].server);
    } finally {
      wait(false);
    }
  }
  return (
    <div className="tool offers" lang={lang}>
      <ToolHeader
        lang={lang}
        disabled={busy}
        label={t.language}
        onChoose={(l) => {
          edit(data);
          setLang(l);
          saveLang(l);
        }}
      />
      <main className="site">
        <h1>{tr("Which offer costs less?", "किस प्रस्ताव में कम खर्च है?", "कोणता पर्याय कमी खर्चाचा आहे?")}</h1>
        <p className="lead">
          {tr(
            "A smaller monthly payment can cost more in the end. Put in both offers and see what each one really costs.",
            "छोटी किस्त आख़िर में महँगी पड़ सकती है। दोनों प्रस्ताव भरिए और देखिए कि हर एक का असली खर्च कितना है।",
            "छोटा हप्ता शेवटी महाग पडू शकतो. दोन्ही पर्याय भरा आणि प्रत्येकाचा खरा खर्च पाहा.",
          )}
        </p>
        {(data.a.sample || data.b.sample) && (
          <strong>
            {t.sampleNote}{" "}
            {ids
              .filter((i) => data[i].sample)
              .join(", ")
              .toUpperCase()}
          </strong>
        )}
        {!result ? (
          <div className="answers entry">
            <div className="tools">
              <button
                disabled={busy}
                className="plain"
                onClick={() => edit(example())}
              >
                {t.sample}
              </button>
              <button disabled={busy} className="link" onClick={() => edit({ a: draft(), b: draft() })}>
                {tr("Clear both", "दोनों हटाएँ", "दोन्ही हटवा")}
              </button>
            </div>
            <div className="sides">
              {ids.map((i) => {
                const d = data[i];
                const replace = (v: Draft) => edit({ ...data, [i]: v });
                return (
                  <fieldset key={i} disabled={busy}>
                    <legend>{i.toUpperCase()}</legend>
                    <label>
                      {p.paper}
                      <textarea ref={i === "b" ? revision : undefined} rows={4} value={d.text} onChange={(e) => replace(draft(e.target.value, d.sample))} />
                    </label>
                    <FilePick
                      label={compareText[lang].add}
                      reading={compareText[lang].reading}
                      isReading={reading === i}
                      disabled={busy}
                      onPick={async (file) => {
                        wait(true);
                        read(i);
                        const reply = await readPage(file);
                        wait(false);
                        read(null);
                        if ("error" in reply) {
                          confirm(false);
                          warn(errorText[lang][reply.error]);
                        } else replace(draft(reply.text));
                      }}
                    />
                    <div className="fields">
                    {keys.map((k) => (
                      <label key={k}>
                        {t.fields[k][0]}
                        <input
                          inputMode={k === "months" ? "numeric" : "decimal"}
                          value={d.values[k]}
                          onChange={(e) => replace({ ...d, values: { ...d.values, [k]: e.target.value } })}
                        />
                        {evidence(d, k, lang) && <mark className="evidence">{evidence(d, k, lang)}</mark>}
                      </label>
                    ))}
                    </div>
                  </fieldset>
                );
              })}
            </div>
            <label>
              <input type="checkbox" checked={checked} disabled={busy} onChange={(e) => confirm(e.target.checked)} />
              {tr(
                "I checked both sets of figures, including the net amounts.",
                "मैंने दोनों की रकम और कटौती जाँची है।",
                "मी दोन्ही रकमा आणि कपात तपासली आहे.",
              )}
            </label>
            <button className="primary go" disabled={busy || !checked} onClick={compare}>
              {busy ? t.working : tr("Compare offers", "तुलना करें", "तुलना करा")}
            </button>
            {error && <p role="alert">{error}</p>}
            <p className="fine">
              {tr(
                "This compares fixed monthly payments. It leaves out separate charges and changing rates.",
                "यहाँ तय मासिक किस्तों की तुलना होती है। अलग शुल्क और बदलती दरें शामिल नहीं हैं।",
                "इथे ठरलेल्या मासिक हप्त्यांची तुलना होते. वेगळे शुल्क आणि बदलते दर यात नाहीत.",
              )}{" "}
              {p.privacy} {p.review}{" "}
              {tr(
                "Confirmed numbers go to Yaani for calculation. Asking about a document sends its text to Sarvam.",
                "पुष्ट अंक गणना के लिए Yaani को जाते हैं। प्रश्न करने पर दस्तावेज़ Sarvam को भेजा जाता है।",
                "तपासलेले आकडे गणनेसाठी Yaani कडे जातात. प्रश्न विचारल्यास मजकूर Sarvam कडे जातो.",
              )}
            </p>
          </div>
        ) : (
          <div className="answers">
            <h2 ref={focus} tabIndex={-1}>
              <mark>{result.summary.text}</mark>
            </h2>
            <div className="tools">
              <ListenButton isOn={reader.now !== null} onClick={reader.toggle} listen={t.listen} stop={t.stop} />
              <button className="link" onClick={() => edit(data)}>
                {t.edit}
              </button>
            </div>
            <div className="strip">
              <strong>{tr("Monthly trade-off", "मासिक अंतर", "मासिक फरक")}</strong>
              <p>
                A · {money(result.a.instalment)} × {result.a.months} &nbsp; B · {money(result.b.instalment)} ×{" "}
                {result.b.months}
              </p>
              {result.a.instalment !== result.b.instalment && (
                <p>
                  {result.a.instalment < result.b.instalment ? "A" : "B"} ·{" "}
                  {money(Math.abs(Math.round(result.a.instalment * 100) - Math.round(result.b.instalment * 100)) / 100)}{" "}
                  {tr("less per month", "कम प्रति माह", "दरमहा कमी")}
                </p>
              )}
            </div>
            <p className="fine">
              {tr("Practise asking for better terms under either offer. Any saving shown is an estimate. No refund is recorded here.",
                "किसी भी प्रस्ताव में बेहतर शर्तें माँगने का अभ्यास करें। बचत अनुमानित है। यहाँ रिफ़ंड दर्ज नहीं होता।",
                "कोणत्याही प्रस्तावात चांगल्या अटी मागण्याचा सराव करा. बचत अंदाजे आहे. इथे परतावा नोंदवला जात नाही.")}
            </p>
            {!data.a.sample && !data.b.sample && result.delta !== null && (
              <Save amount={Math.abs(result.delta)} kind="comparison" lang={lang} />
            )}
            {reader.voiceDown && <p role="alert">{t.voiceDown}</p>}
            <div className="sides">
              {ids.map((i) => {
                const o = result[i];
                return (
                  <article key={i}>
                    <h3>
                      {i.toUpperCase()} · {t.rows.cost}
                    </h3>
                    <strong className="total">{money(o.cost)}</strong>
                    <p>
                      {money(o.instalment)} × {o.months} = {money(o.paid)}
                    </p>
                    <p>
                      {money(o.paid)} − {money(o.received)} = {money(o.cost)}
                    </p>
                    {keys.map((k) => (
                      <div key={k}>
                        {t.fields[k][0]} · {k === "months" ? o[k] : money(o[k])}
                        <br />
                        <mark className="evidence">
                          {evidence(data[i], k, lang) ?? tr("Entered by you", "आपने भरा", "तुम्ही भरले")}
                        </mark>
                      </div>
                    ))}
                    {data[i].text.trim() && data[i].text.length <= 150000 && (
                      <Conversation lang={lang} text={data[i].text} />
                    )}
                    <Simulator paper={data[i].text} loan={o} lang={lang} />
                    <Actions lang={lang} loan={o} sample={data[i].sample} revise={() => revise(data[i])} />
                  </article>
                );
              })}
            </div>
            <div className="tools">
              <button
                className="plain"
                onClick={() => {
                  const report = [
                    result.summary.text,
                    ...ids.flatMap((i) => [
                      i.toUpperCase() + (data[i].sample ? " · " + t.sampleNote : ""),
                      ...keys.map(
                        (k) =>
                          t.fields[k][0] +
                          " · " +
                          (k === "months" ? result[i][k] : money(result[i][k])) +
                          " — " +
                          (evidence(data[i], k, lang) ?? tr("Entered by you", "आपने भरा", "तुम्ही भरले")),
                      ),
                      result[i].voice.text,
                    ]),
                  ].join("\n");
                  const a = document.createElement("a");
                  a.href = URL.createObjectURL(new Blob([report], { type: "text/plain;charset=utf-8" }));
                  a.download = "yaani-offers.txt";
                  a.click();
                  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
                }}
              >
                {tr("Download evidence", "प्रमाण डाउनलोड करें", "पुरावा डाउनलोड करा")}
              </button>
              <button className="link" onClick={() => revise(data.a)}>
                {tr(
                  "Keep A and replace B with a revision",
                  "A रखें और B में नया प्रस्ताव डालें",
                  "A ठेवा आणि B मध्ये नवा प्रस्ताव भरा",
                )}
              </button>
            </div>
          </div>
        )}
        <p>
          {tr(
            "Unsure? Ask a person at the lender for written terms.",
            "संदेह है? ऋणदाता से लिखित शर्तें माँगें।",
            "शंका आहे? कर्जदात्याकडे लेखी अटी मागा.",
          )}
        </p>
        <nav className="tools">
          <a href="/learn#emi">{tr("When a smaller EMI costs more", "छोटी किस्त कब महँगी पड़ती है", "लहान हप्ता कधी महाग पडतो")}</a>
          <a href="/loan">{tr("One loan", "एक ऋण", "एक कर्ज")}</a>
          <a href="/lens">{tr("Other documents", "अन्य दस्तावेज़", "इतर कागदपत्रे")}</a>
          <a href="/read">{tr("Read terms", "शर्तें पढ़ें", "अटी वाचा")}</a>
          <a href="/compare">{tr("Check a promise", "वादा जाँचें", "वचन तपासा")}</a>
        </nav>
      </main>
    </div>
  );
}
