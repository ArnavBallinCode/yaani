"use client";
import { useState, useEffect } from "react";
import { type Entry, append, key, records, today, totals } from "@/lib/savings";
import { money } from "@/lib/loan-text";
import { readLoanInput } from "@/lib/loan-input";
import { daysLeft } from "@/lib/cancel";
import { cancelText, leftText } from "@/lib/cancel-text";
import { ToolHeader } from "../tool";
import { savedLang, saveLang } from "@/lib/saved-lang";
import type { SummaryLang } from "@/lib/summary-view";
import "../tool.css";
import "../offers/offers.css";
export default function Savings() {
  const [lang, change] = useState<SummaryLang>("en");
  const tr = (en: string, hi: string, mr: string) => ({ en, hi, mr })[lang];
  const [list, set] = useState<Entry[]>([]),
    [bad, fail] = useState(false),
    [kind, choose] = useState<Entry["kind"]>("charge"),
    [amount, enter] = useState(""),
    [date, pick] = useState(""),
    [invalid, warn] = useState(false);
  function refresh() {
    try {
      set(records());
      fail(false);
    } catch {
      fail(true);
    }
  }
  useEffect(() => {
    change(savedLang());
    pick(today());
    refresh();
    window.addEventListener("storage", refresh);
    window.addEventListener("pageshow", refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("pageshow", refresh);
    };
  }, []);
  const t = totals(list);
  const names = {
    comparison: tr("Potential difference", "संभावित अंतर", "संभाव्य फरक"),
    charge: tr("Charge identified", "मिला शुल्क", "आढळलेले शुल्क"),
    refund: tr("Refund received", "वापस मिले", "परत मिळाले"),
    deadline: tr("Cancellation deadline", "रद्द करने की तारीख", "रद्द करण्याची तारीख"),
  };
  return (
    <div lang={lang} className="tool offers">
      <ToolHeader
        lang={lang}
        label="Language"
        disabled={false}
        onChoose={(l) => {
          change(l);
          saveLang(l);
        }}
      />
      <main className="site">
        <h1>{tr("My money records", "मेरे पैसे का हिसाब", "माझा हिशेब")}</h1>
        <p className="lead">
          {tr(
            "Charges you found, money you got back and dates to cancel by. Kept only in this browser.",
            "जो शुल्क मिले, जो पैसे वापस आए और रद्द करने की तारीखें। सब सिर्फ़ इसी ब्राउज़र में रहता है।",
            "सापडलेले शुल्क, परत मिळालेले पैसे आणि रद्द करण्याच्या तारखा. सगळं फक्त याच ब्राउझरमध्ये राहतं.",
          )}
        </p>
        {bad ? (
          <p role="alert">{tr("Cannot read browser storage.", "रिकॉर्ड उपलब्ध नहीं।", "नोंदी उपलब्ध नाहीत.")}</p>
        ) : (
          <>
            {list.length > 0 ? (
              <dl className="tally">
                {[
                  [names.refund, t.refunds, money(t.refunds)] as const,
                  [names.charge, t.charges, money(t.charges)] as const,
                  [names.comparison, t.potential, money(t.potential)] as const,
                  [tr("Offers compared", "तुलना किए प्रस्ताव", "तुलना केलेले पर्याय"), t.offers, t.offers] as const,
                ]
                  .filter(([, amount]) => amount > 0)
                  .map(([title, , shown]) => (
                    <div key={title}>
                      <dt>{title}</dt>
                      <dd className="total">{shown}</dd>
                    </div>
                  ))}
              </dl>
            ) : (
              <p className="strip">
                {tr(
                  "Nothing saved yet. Add your first one here, or save it from the loan and cancel pages.",
                  "अभी कुछ नहीं सहेजा है। पहली प्रविष्टि यहाँ जोड़िए, या लोन और रद्द करने वाले पेज से सहेजिए।",
                  "अजून काही जतन केलेलं नाही. पहिली नोंद इथे जोडा, किंवा कर्ज आणि रद्द करण्याच्या पानावरून जतन करा.",
                )}
              </p>
            )}
            <form
              className="answers record"
              onSubmit={(e) => {
                e.preventDefault();
                const n = kind === "deadline" ? 0 : readLoanInput(amount, lang, "received");
                try {
                  if (n === null || !append({ kind, paise: Math.round(n * 100), date })) {
                    warn(true);
                    return;
                  }
                  enter("");
                  warn(false);
                  refresh();
                } catch {
                  warn(true);
                }
              }}
            >
              <label>
                {tr("New record", "नई प्रविष्टि", "नवीन नोंद")}
                <select
                  value={kind}
                  onChange={(e) => {
                    choose(e.target.value as Entry["kind"]);
                    warn(false);
                    enter("");
                  }}
                >
                  {(["charge", "refund", "deadline"] as const).map((k) => (
                    <option key={k} value={k}>
                      {names[k]}
                    </option>
                  ))}
                </select>
              </label>
              {kind !== "deadline" && (
                <label>
                  {tr("Amount (₹)", "रकम (₹)", "रक्कम (₹)")}
                  <input required inputMode="decimal" value={amount} onChange={(e) => enter(e.target.value)} />
                </label>
              )}
              <label>
                {tr("Date", "तारीख", "दिनांक")}
                <input
                  type="date"
                  required
                  value={date}
                  max={kind === "deadline" ? undefined : today()}
                  onChange={(e) => pick(e.target.value)}
                />
              </label>
              <button className="primary">{tr("Save locally", "सहेजें", "जतन करा")}</button>
              {invalid && (
                <p role="alert">
                  {tr(
                    "Check the amount and date. Identical daily entries count once. Limit 150.",
                    "राशि और तारीख जाँचें। एक जैसी प्रविष्टियाँ एक बार। सीमा 150।",
                    "रक्कम आणि तारीख तपासा. समान नोंद एकदाच. मर्यादा 150.",
                  )}
                </p>
              )}
            </form>
            {list
              .slice()
              .sort((a, b) => a.date.localeCompare(b.date))
              .map((e) => (
                <article className="entry-row" key={JSON.stringify(e)}>
                  <strong>
                    {names[e.kind]} · {e.date}
                  </strong>
                  {e.kind === "deadline" ? (
                    <mark>{leftText(lang, daysLeft(e.date, today()))}</mark>
                  ) : (
                    money(e.paise / 100)
                  )}
                  <button
                    className="link"
                    onClick={() => {
                      try {
                        localStorage.setItem(
                          key,
                          JSON.stringify(
                            records().filter((r) => r.kind !== e.kind || r.date !== e.date || r.paise !== e.paise),
                          ),
                        );
                        refresh();
                      } catch {
                        fail(true);
                      }
                    }}
                  >
                    {tr("Remove", "हटाएँ", "काढा")}
                  </button>
                </article>
              ))}
          </>
        )}
        {(bad || list.length > 0) && (
          <button
            className="plain"
            onClick={() => {
              if (confirm(tr("Erase all records?", "सभी हटाएँ?", "सर्व हटवा?"))) {
                try {
                  localStorage.removeItem(key);
                  refresh();
                } catch {
                  fail(true);
                }
              }
            }}
          >
            {tr("Erase all", "सभी हटाएँ", "सर्व हटवा")}
          </button>
        )}
        <p className="fine">
          {tr(
            "Anyone using this browser can see these. Yaani sends no alerts. Possible savings can overlap, and a refund counts only once you have the money.",
            "इस ब्राउज़र का इस्तेमाल करने वाला कोई भी इन्हें देख सकता है। Yaani कोई सूचना नहीं भेजती। संभावित बचत दोहर सकती है। पैसे मिलने पर ही वापसी दर्ज कीजिए।",
            "हा ब्राउझर वापरणारं कोणीही हे पाहू शकतं. Yaani सूचना पाठवत नाही. संभाव्य बचत दोनदा मोजली जाऊ शकते. पैसे मिळाल्यावरच परतावा नोंदवा.",
          )}
        </p>
        <nav className="tools">
          <a href="/offers">{tr("Compare offers", "तुलना", "तुलना")}</a>
          <a href="/cancel">{cancelText[lang].title}</a>
          <a href="/lens">{tr("Scan terms", "शर्तें पढ़ें", "अटी वाचा")}</a>
        </nav>
      </main>
    </div>
  );
}
