"use client";
import { useState } from "react";
import type { Loan } from "@yaani/core";
import type { SummaryLang } from "@/lib/summary-view";
import { loanText, money } from "@/lib/loan-text";
import { difference } from "@/lib/negotiation";
import { Negotiation } from "./negotiation";
import { WhatsAppLink } from "../tool";

export function Actions({ lang, loan, sample, revise }: { lang: SummaryLang; loan: Loan; sample: boolean; revise?: () => void }) {
  const tr = (en: string, hi: string, mr: string) => ({ en, hi, mr })[lang];
  const t = loanText[lang],
    deduction = difference(loan);
  const context = [
    sample ? t.sampleNote : "",
    t.fields.borrowed[0] + " " + money(loan.borrowed),
    t.fields.received[0] + " " + money(loan.received),
    money(loan.instalment) + " × " + loan.months,
  ]
    .filter(Boolean)
    .join(" · ");
  const drafts = [
    [
      tr("Clarify", "स्पष्टीकरण", "स्पष्टीकरण"),
      tr(
        `Please confirm these figures and explain the difference of ${deduction} in writing.`,
        `कृपया इन आँकड़ों की पुष्टि करें और ${deduction} का अंतर लिखकर समझाएँ।`,
        `कृपया आकडे तपासून ${deduction} चा फरक लेखी समजावून सांगा.`,
      ),
    ],
    [
      tr("Itemise fees", "शुल्क विवरण", "शुल्क तपशील"),
      tr(
        "Please list each fee, tax and deduction and the exact clause for each.",
        "हर शुल्क, कर और कटौती की सूची और संबंधित धारा भेजें।",
        "प्रत्येक शुल्क, कर आणि कपात यांची यादी व संबंधित कलम पाठवा.",
      ),
    ],
    [
      tr("Request a waiver", "छूट माँगें", "सवलत मागा"),
      tr(
        "Can you waive any fees and send the revised net amount, EMI and repayment schedule?",
        "क्या आप शुल्क में छूट देकर नई शुद्ध राशि, किस्त और भुगतान तालिका भेज सकते हैं?",
        "शुल्क कमी करून नवीन निव्वळ रक्कम, हप्ता आणि परतफेड वेळापत्रक पाठवाल का?",
      ),
    ],
  ];
  const [kind, choose] = useState(0),
    [edited, set] = useState<string | null>(null),
    [status, notify] = useState("");
  const message = edited ?? context + "\n" + drafts[kind]![1];
  return (
    <details className="scenario">
      <summary>{revise
        ? tr("Practise and write to the lender", "अभ्यास करें और ऋणदाता को लिखें", "सराव करा आणि कर्जदात्याला लिहा")
        : tr("Write to the lender", "ऋणदाता को लिखें", "कर्जदात्याला लिहा")}</summary>
      {revise && <Negotiation loan={loan} lang={lang} />}
      <div className="tools">
        {drafts.map(([name], i) => (
          <button
            className="link"
            key={i}
            aria-pressed={i === kind}
            onClick={() => {
              choose(i);
              set(null);
              notify("");
            }}
          >
            {name}
          </button>
        ))}
      </div>
      <label>
        {tr(
          "Edit for WhatsApp or email. Only you send it.",
          "WhatsApp या ईमेल के लिए बदलें। आप खुद भेजें।",
          "WhatsApp किंवा ईमेलसाठी बदला. स्वतः पाठवा.",
        )}
        <textarea
          value={message}
          rows={6}
          onChange={(e) => {
            set(e.target.value);
            notify("");
          }}
        />
      </label>
      <div className="send">
        <button
          className="plain"
          disabled={!message.trim()}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(message);
              notify(t.copied);
            } catch {
              notify(tr("Select and copy manually.", "खुद कॉपी करें।", "स्वतः कॉपी करा."));
            }
          }}
        >
          {t.copy}
        </button>
        <WhatsAppLink text={message} lang={lang} />
      </div>
      <span role="status">{status}</span>
      {revise && <>
        <p className="fine">
          {tr("Have a revised quote? This offer moves to A. The other offer and both drafts will be cleared. Enter the new quote in B.",
            "नया प्रस्ताव मिला? यह प्रस्ताव A में रहेगा। दूसरा प्रस्ताव और दोनों मसौदे हट जाएँगे। नया प्रस्ताव B में भरें।",
            "नवा प्रस्ताव मिळाला? हा प्रस्ताव A मध्ये राहील. दुसरा प्रस्ताव आणि दोन्ही मसुदे हटतील. नवा प्रस्ताव B मध्ये भरा.")}
        </p>
        <button className="plain" onClick={revise}>
          {tr("Compare this offer with a revision", "इस प्रस्ताव की नए से तुलना करें", "या प्रस्तावाची नव्या प्रस्तावाशी तुलना करा")}
        </button>
      </>}
    </details>
  );
}
