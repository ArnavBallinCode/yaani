"use client";
import { useState } from "react";
import type { Loan } from "@yaani/core";
import { suggestedCount, fixedPenalty, intent, simulate, type Scenario } from "@/lib/scenarios";
import { readLoanInput } from "@/lib/loan-input";
import { money } from "@/lib/loan-text";
import type { SummaryLang } from "@/lib/summary-view";
import { useRecorder } from "../widget/use-voice";

export function Simulator({ loan, lang, paper = "" }: { loan: Loan; lang: SummaryLang; paper?: string }) {
  const penalty = fixedPenalty(paper);
  const [mode, select] = useState<Scenario>("miss"),
    [count, setCount] = useState(""),
    [amount, setAmount] = useState("");
  const [question, ask] = useState(""),
    [notice, warn] = useState(""),
    [busy, wait] = useState(false);
  const tr = (en: string, hi: string, mr: string) => ({ en, hi, mr })[lang];
  const labels = {
    miss: [
      tr("Miss payments", "किस्त चूकना", "हप्ता चुकणे"),
      tr("Payments missed", "छूटी किस्तें", "चुकलेले हप्ते"),
      tr("Fixed fee per miss", "हर बार का शुल्क", "प्रत्येक वेळचे शुल्क"),
    ],
    close: [
      tr("Close early", "जल्दी बंद करें", "लवकर बंद करा"),
      tr("Instalments already paid", "भरी हुई किस्तें", "भरलेले हप्ते"),
      tr(
        "All-in settlement quote after that payment",
        "उस किस्त के बाद पूरी निपटान राशि",
        "त्या हप्त्यानंतरची पूर्ण परतफेड रक्कम",
      ),
    ],
    waive: [
      tr("Waive a deduction", "कटौती माफ़", "कपात माफ"),
      "",
      tr("Amount credited back", "वापस मिली रकम", "परत मिळालेली रक्कम"),
    ],
    extend: [
      tr("Longer term", "अवधि बढ़ाएँ", "मुदत वाढवा"),
      tr("New total months", "नई अवधि (महीने)", "नवीन कालावधी (महिने)"),
      tr("Revised EMI from lender", "नई किस्त", "नवीन हप्ता"),
    ],
  };
  function choose(m: Scenario) {
    select(m);
    setCount("");
    setAmount("");
    warn("");
  }
  function understand(q: string) {
    const m = intent(q);
    setCount("");
    setAmount("");
    if (!m) {
      warn(tr("Choose one scenario below.", "नीचे एक विकल्प चुनें।", "खाली एक पर्याय निवडा."));
      return;
    }
    choose(m);
    if (m !== "waive") setCount(suggestedCount(q, lang));
  }
  const failed = () => warn(tr("Voice unavailable. Type instead.", "आवाज़ उपलब्ध नहीं। लिखें।", "आवाज उपलब्ध नाही. लिहा."));
  const mic = useRecorder(async (audio) => {
    wait(true);
    try {
      const body = new FormData();
      body.append("audio", audio);
      body.append("lang", lang);
      const r = await fetch("/api/v1/compare/told", { method: "POST", body });
      if (!r.ok) throw Error();
      const { text } = await r.json();
      ask(text);
      understand(text);
    } catch {
      failed();
    } finally {
      wait(false);
    }
  }, failed);
  const result = simulate(loan, mode, readLoanInput(count, lang, "months"), readLoanInput(amount, lang, "received"));
  return (
    <details
      className="scenario"
      onToggle={(e) => {
        if (!e.currentTarget.open) mic.stop(false);
      }}
    >
      <summary>{tr("What if I change the plan?", "अगर योजना बदलूँ?", "योजना बदलली तर?")}</summary>
      <p>
        {tr(
          "Try “What if I miss 3 payments?” Audio goes to Sarvam. Verify the selected option and use confirmed figures. All other terms stay fixed.",
          "पूछें “अगर मैं 3 किस्तें नहीं भर पाया?” आवाज़ Sarvam को भेजी जाती है। विकल्प और रकम जाँचें। बाकी शर्तें वही हैं।",
          "विचारा “3 हप्ते चुकले तर?” आवाज Sarvam कडे जातो. पर्याय आणि रक्कम तपासा. इतर अटी तशाच राहतात.",
        )}
      </p>
      <div className="tools">
        <button className="plain" disabled={busy} onClick={() => (mic.recording ? mic.stop() : void mic.start())}>
          {mic.recording ? tr("Stop", "रोकें", "थांबा") : tr("Speak", "बोलें", "बोला")}
        </button>
        <input
          aria-label={tr("Question", "सवाल", "प्रश्न")}
          value={question}
          disabled={busy || mic.recording}
          onChange={(e) => {
            ask(e.target.value);
            understand(e.target.value);
          }}
        />
      </div>
      {notice && <p role="status">{notice}</p>}
      <label>
        {tr("Scenario", "विकल्प", "पर्याय")}
        <select
          value={mode}
          onChange={(e) => {
            ask("");
            choose(e.target.value as Scenario);
          }}
        >
          {Object.entries(labels).map(([key, [name]]) => (
            <option key={key} value={key}>
              {name}
            </option>
          ))}
        </select>
      </label>
      {mode !== "waive" && (
        <label>
          {labels[mode][1]}
          <input inputMode="numeric" value={count} onChange={(e) => setCount(e.target.value)} />
        </label>
      )}
      <label>
        {labels[mode][2]} (₹)
        <input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
      </label>
      {mode === "miss" && penalty && (
        <p>
          <mark>{penalty.line}</mark>{" "}
          <button className="link" onClick={() => setAmount(String(penalty.amount))}>
            {tr("Use this fee", "यह शुल्क लें", "हे शुल्क वापरा")}
          </button>
        </p>
      )}
      <p role="status">
        {result ? (
          <>
            <b>{tr("Total cost", "कुल खर्च", "एकूण खर्च")}</b> {money(result.before)} → {money(result.after)}{" "}
            <mark>
              {result.change > 0 ? "+" : ""}
              {money(result.change)}
            </mark>
          </>
        ) : (
          tr(
            "Enter a valid quote or fixed fee. Ask the lender if unsure.",
            "सही रकम भरें। संदेह हो तो ऋणदाता से पूछें।",
            "योग्य रक्कम भरा. शंका असल्यास कर्जदात्याला विचारा.",
          )
        )}
      </p>
    </details>
  );
}
