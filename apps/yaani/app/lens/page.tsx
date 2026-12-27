"use client";
import { findPaper, paperExamples } from "@/lib/agreement-examples";
import { AgreementArt } from "../agreement-art";
import { PayLater } from "./pay-later";
import { useState, useEffect } from "react";
import { readPage } from "@/lib/loan-paper";
import { errorText } from "@/lib/ui-text";
import { savedLang, saveLang } from "@/lib/saved-lang";
import type { SummaryLang } from "@/lib/summary-view";
import { compareText } from "@/lib/compare-text";
import { FilePick, ToolHeader } from "../tool";
import { Conversation } from "./conversation";
import "../tool.css";
import "../offers/offers.css";
import styles from "./example.module.css";

const topics = [
  ["Pay later", "बाद में भुगतान", "नंतर पैसे द्या", "processing|interest|late|penalty|down payment|शुल्क|ब्याज|व्याज"],
  ["Credit card", "क्रेडिट कार्ड", "क्रेडिट कार्ड", "minimum|interest|due date|finance charge|late|न्यूनतम|किमान|व्याज|ब्याज"],
  ["Insurance", "बीमा", "विमा", "exclu|surrender|waiting|deductible|premium|अपवर्जन|प्रतीक्षा|हप्ता"],
  ["Gym", "जिम", "जिम", "cancel|renew|lock.in|refund|रद्द|नवीनीकरण|परतावा"],
  ["Rent", "किराया", "भाडे", "deposit|deduct|notice|lock.in|maintenance|जमा|कटौती|ठेव|कपात"],
  ["Subscription", "सदस्यता", "सदस्यत्व", "trial|renew|cancel|billing|recurring|रद्द|नूतनीकरण|नवीनीकरण"],
] as const;
const rent = findPaper("rent")!;
const topicOf = (paper: (typeof paperExamples)[number]) => topics.findIndex(([name]) => name === paper.name.en);

export default function Lens() {
  const [lang, change] = useState<SummaryLang>("en"),
    [topic, pick] = useState(0);
  const [docs, set] = useState([""]),
    [reading, wait] = useState<number | null>(null),
    [error, warn] = useState(""),
    [review, open] = useState(false);
  const tr = (en: string, hi: string, mr: string) => ({ en, hi, mr })[lang];
  const busy = reading !== null,
    example = paperExamples.find(paper => docs[0] === paper.text),
    t = compareText[lang];
  // Never attach the sample answer to an edited document or a comparison.
  const shown = review && docs.length === 1 && example && topicOf(example) === topic ? example : null;
  useEffect(() => {
    change(savedLang());
    const paper = findPaper(new URLSearchParams(location.search).get("sample"));
    if (paper && topicOf(paper) >= 0) {
      set([paper.text]);
      pick(topicOf(paper));
      open(true);
    }
  }, []);
  function replace(i: number, v: string) {
    set(docs.map((d, k) => (k === i ? v : d)));
    warn("");
  }
  return (
    <div className={`tool offers ${shown ? styles.sample : ""}`} lang={lang}>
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
        {shown && (
          <div className={styles.links}>
            <a href="/#examples">← {tr("All examples", "सभी उदाहरण", "सर्व उदाहरणे")}</a>
            <a href="/read">{tr("Check my agreement", "अपना समझौता जाँचिए", "माझा करार तपासा")} →</a>
          </div>
        )}
        <div className={shown ? styles.heading : undefined}>
          {shown && <AgreementArt kind={shown.id} />}
          <h1>{shown?.question[lang] ?? tr("Find the costly lines", "खर्च वाली शर्तें खोजें", "खर्चाच्या अटी शोधा")}</h1>
        </div>
        {shown ? (
          <div className={styles.finding}>
            <div>
              <h2>{tr("What it means", "इसका मतलब", "याचा अर्थ")}</h2>
              <p className="lead">{shown.explanation[lang]}</p>
            </div>
            <div>
              <h2>{tr("The exact line", "मूल पंक्ति", "मूळ ओळ")}</h2>
              <blockquote lang="en"><mark>{shown.line}</mark></blockquote>
              <p className="fine">{t.sampleNote}</p>
            </div>
          </div>
        ) : (
          <>
            <p className="lead">
              {tr(
                "Add an agreement for rent, insurance, a gym or a card. Yaani marks the lines about money and answers your questions from them.",
                "किराए, बीमा, जिम या कार्ड का काग़ज़ जोड़िए। Yaani पैसे वाली पंक्तियाँ दिखाती है और आपके सवालों के जवाब उन्हीं से देती है।",
                "भाडं, विमा, जिम किंवा कार्डचा कागद जोडा. Yaani पैशांच्या ओळी दाखवते आणि तुमच्या प्रश्नांची उत्तरं त्यातूनच देते.",
              )}
            </p>
            <div className="topics" role="group" aria-label={tr("Look for", "श्रेणी", "प्रकार")}>
              {topics.map(([en, hi, mr], i) => (
                <button key={en} type="button" aria-pressed={i === topic} onClick={() => pick(i)}>
                  {tr(en, hi, mr)}
                </button>
              ))}
            </div>
          </>
        )}
        {!docs[0] && (
          <button
            className="plain"
            disabled={busy}
            onClick={() => {
              set([rent.text]);
              pick(topicOf(rent));
              warn("");
            }}
          >
            {t.sample}
          </button>
        )}
        {example && !shown && <p className="fine">{t.sampleNote}</p>}
        <div className="sides">
          {docs.map((d, i) => {
            const re = new RegExp(topics[topic]![3], "i");
            const lines = d.split(/\r?\n/).filter((l) => re.test(l));
            return (
              <article key={i}>
                {docs.length > 1 && <h2>{i ? "B" : "A"}</h2>}
                {!review ? (
                  <fieldset disabled={busy}>
                    <label>
                      {tr("Paste the terms, or add the paper", "शर्तें पेस्ट कीजिए या काग़ज़ जोड़िए", "अटी पेस्ट करा किंवा कागद जोडा")}
                      <textarea rows={8} value={d} onChange={(e) => replace(i, e.target.value)} />
                    </label>
                    <FilePick
                      label={t.add}
                      reading={t.reading}
                      isReading={reading === i}
                      disabled={busy}
                      onPick={async (file) => {
                        wait(i);
                        const response = await readPage(file);
                        wait(null);
                        if ("error" in response) warn(errorText[lang][response.error]);
                        else replace(i, response.text);
                      }}
                    />
                    {d.length > 150000 && (
                      <p role="alert">
                        {tr("Shorten to 150,000 characters.", "1,50,000 अक्षर तक रखें।", "1,50,000 अक्षरांपर्यंत ठेवा.")}
                      </p>
                    )}
                  </fieldset>
                ) : (
                  <>
                    <Conversation key={lang} lang={lang} text={d} suggestion={shown?.followUp[lang]} />
                    <details>
                      <summary>{tr("All source lines", "सभी पंक्तियाँ", "सर्व ओळी")}</summary>
                      <p className="evidence">{d}</p>
                    </details>
                  </>
                )}
                {d && (
                  <div>
                    <b>
                      {tr("Lines to check", "ये पंक्तियाँ देखिए", "या ओळी पाहा")} · {lines.length}
                    </b>
                    {!lines.length && (
                      <p>
                        {tr(
                          "No line matched this topic. The paper may still have costs, so read it or ask below.",
                          "इस विषय की कोई पंक्ति नहीं मिली। काग़ज़ में फिर भी खर्च हो सकता है, इसलिए पढ़िए या पूछिए।",
                          "या विषयाची ओळ सापडली नाही. कागदात तरीही खर्च असू शकतो, म्हणून वाचा किंवा विचारा.",
                        )}
                      </p>
                    )}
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
        {error && <p role="alert">{error}</p>}
        <p className="fine">
          {tr(
            "Remove personal details first. Files may go to Sarvam to be read. The marked lines come from a word search and can miss some, so ask the company too.",
            "पहले निजी जानकारी हटाइए। फ़ाइलें पढ़ने के लिए Sarvam को जा सकती हैं। पंक्तियाँ शब्द खोज से मिलती हैं और कुछ छूट सकती हैं, इसलिए कंपनी से भी पूछिए।",
            "आधी खाजगी माहिती काढा. फाइल वाचण्यासाठी Sarvam कडे जाऊ शकते. ओळी शब्द शोधातून मिळतात आणि काही सुटू शकतात, म्हणून कंपनीलाही विचारा.",
          )}
        </p>
        {topic === 0 && <PayLater lang={lang} />}
        <nav className="tools">
          <a href="/learn#cash">{tr("The cost of losing a cash discount", "नकद छूट खोने की कीमत", "रोख सवलत गमावण्याची किंमत")}</a>
          <a href="/offers">{tr("Compare loans", "ऋण तुलना", "कर्ज तुलना")}</a>
          <a href="/read">{tr("Explain pasted terms", "शर्तें समझें", "अटी समजून घ्या")}</a>
        </nav>
      </main>
    </div>
  );
}
