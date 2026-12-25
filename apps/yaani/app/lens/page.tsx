"use client";
import { PayLater } from "./pay-later";
import { useState, useEffect } from "react";
import { readPage } from "@/lib/loan-paper";
import { errorText } from "@/lib/ui-text";
import { savedLang, saveLang } from "@/lib/saved-lang";
import type { SummaryLang } from "@/lib/summary-view";
import { ToolHeader } from "../tool";
import { Conversation } from "./conversation";
import "../tool.css";
import "../offers/offers.css";

const topics = [
  ["Pay later", "बाद में भुगतान", "नंतर पैसे द्या", "processing|interest|late|penalty|down payment|शुल्क|ब्याज|व्याज"],
  ["Credit card", "क्रेडिट कार्ड", "क्रेडिट कार्ड", "minimum|interest|due date|finance charge|late|न्यूनतम|किमान|व्याज|ब्याज"],
  ["Insurance", "बीमा", "विमा", "exclu|surrender|waiting|deductible|premium|अपवर्जन|प्रतीक्षा|हप्ता"],
  ["Gym", "जिम", "जिम", "cancel|renew|lock.in|refund|रद्द|नवीनीकरण|परतावा"],
  ["Rent", "किराया", "भाडे", "deposit|deduct|notice|lock.in|maintenance|जमा|कटौती|ठेव|कपात"],
  ["Subscription", "सदस्यता", "सदस्यत्व", "trial|renew|cancel|billing|recurring|रद्द|नूतनीकरण|नवीनीकरण"],
] as const;
export default function Lens() {
  const [lang, change] = useState<SummaryLang>("en"),
    [topic, pick] = useState(0);
  const [docs, set] = useState([""]),
    [busy, wait] = useState(false),
    [error, warn] = useState(""),
    [review, open] = useState(false);
  const tr = (en: string, hi: string, mr: string) => ({ en, hi, mr })[lang];
  useEffect(() => change(savedLang()), []);
  function replace(i: number, v: string) {
    set(docs.map((d, k) => (k === i ? v : d)));
    warn("");
  }
  return (
    <div className="tool offers" lang={lang}>
      <ToolHeader
        lang={lang}
        label="Language"
        disabled={busy}
        onChoose={(l) => {
          change(l);
          saveLang(l);
        }}
      />
      <main className="site">
        <h1>{tr("Find the costly lines", "खर्च वाली शर्तें खोजें", "खर्चाच्या अटी शोधा")}</h1>
        <p>
          {tr(
            "Remove personal details. Files may go to Sarvam for reading. Keyword matches below are local and can miss important terms. Ask the provider for help.",
            "निजी जानकारी हटाएँ। फ़ाइलें Sarvam को जा सकती हैं। शब्द खोज में शर्तें छूट सकती हैं। कंपनी से भी पूछें।",
            "खाजगी माहिती काढा. फाइल Sarvam कडे जाऊ शकते. शब्द शोधात अटी सुटू शकतात. कंपनीला विचारा.",
          )}
        </p>
        <div className="tools">
          <a href="/offers">{tr("Compare loans", "ऋण तुलना", "कर्ज तुलना")}</a>
          <a href="/read">{tr("Explain pasted terms", "शर्तें समझें", "अटी समजून घ्या")}</a>
        </div>
        <label>
          {tr("Look for", "श्रेणी", "प्रकार")}
          <select value={topic} onChange={(e) => pick(Number(e.target.value))}>
            {topics.map(([en, hi, mr], i) => (
              <option key={en} value={i}>
                {tr(en, hi, mr)}
              </option>
            ))}
          </select>
        </label>
        <div className="sides">
          {docs.map((d, i) => {
            const re = new RegExp(topics[topic]![3], "i");
            const lines = d.split(/\r?\n/).filter((l) => re.test(l));
            return (
              <article key={i}>
                <h2>{i ? "B" : "A"}</h2>
                {!review ? (
                  <fieldset disabled={busy}>
                    <label>
                      {tr("Photo or PDF", "फ़ोटो या PDF", "फोटो किंवा PDF")}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,application/pdf"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          e.target.value = "";
                          if (!f) return;
                          wait(true);
                          const response = await readPage(f);
                          wait(false);
                          if ("error" in response) warn(errorText[lang][response.error]);
                          else replace(i, response.text);
                        }}
                      />
                    </label>
                    <label>
                      {tr("Check or paste text", "जाँचें या पेस्ट करें", "तपासा किंवा पेस्ट करा")}
                      <textarea rows={8} value={d} onChange={(e) => replace(i, e.target.value)} />
                    </label>
                    {d.length > 150000 && (
                      <p role="alert">
                        {tr("Shorten to 150,000 characters.", "1,50,000 अक्षर तक रखें।", "1,50,000 अक्षरांपर्यंत ठेवा.")}
                      </p>
                    )}
                  </fieldset>
                ) : (
                  <>
                    <Conversation key={lang} lang={lang} text={d} />
                    <details>
                      <summary>{tr("All source lines", "सभी पंक्तियाँ", "सर्व ओळी")}</summary>
                      <p className="evidence">{d}</p>
                    </details>
                  </>
                )}
                {d && (
                  <div>
                    <b>
                      {tr("Keyword matches", "मिलते शब्द", "जुळलेले शब्द")} · {lines.length}
                    </b>
                    {lines.slice(0, 25).map((l, k) => (
                      <p key={k} className="evidence">
                        <mark>{l}</mark>
                      </p>
                    ))}
                    {lines.length > 25 && <small>1–25 / {lines.length}</small>}
                  </div>
                )}
              </article>
            );
          })}
        </div>
        <div className="tools">
          <button
            className="primary"
            disabled={busy || docs.some((d) => !d.trim() || d.length > 150000)}
            onClick={() => open(!review)}
          >
            {review ? tr("Edit", "बदलें", "बदला") : tr("Ask about these terms", "सवाल पूछें", "प्रश्न विचारा")}
          </button>
          {!review && (
            <button
              className="link"
              disabled={busy}
              onClick={() => set(docs.length === 1 ? [docs[0]!, ""] : [docs[0]!])}
            >
              {docs.length === 1
                ? tr("Compare another document", "दूसरा दस्तावेज़ जोड़ें", "दुसरा दस्तऐवज जोडा")
                : tr("Remove B", "B हटाएँ", "B काढा")}
            </button>
          )}
          <button
            disabled={busy}
            className="link"
            onClick={() => {
              set([""]);
              open(false);
              warn("");
            }}
          >
            {tr("Clear", "हटाएँ", "पुसा")}
          </button>
        </div>
        {topic === 0 && <PayLater lang={lang} />}
        {error && <p role="alert">{error}</p>}
      </main>
    </div>
  );
}
