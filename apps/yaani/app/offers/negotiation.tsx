import { useState } from "react";
import type { Loan } from "@yaani/core";
import { negotiationReply } from "@/lib/negotiation";
import { ASKS, type Ask } from "@/lib/practice-call";
import { practiceCallText } from "@/lib/practice-call-text";
import { ownOfferText } from "@/lib/own-offer-text";
import type { SummaryLang } from "@/lib/summary-view";

export function Negotiation({ loan, lang }: { loan: Loan; lang: SummaryLang }) {
  const t = practiceCallText[lang];
  const own = ownOfferText[lang];
  const [question, setQuestion] = useState("");
  const [asked, setAsked] = useState<Ask[]>([]);
  const [response, setResponse] = useState(own.greeting);
  const next = ASKS.find((ask) => !asked.includes(ask));
  return (
    <form className="strip" onSubmit={(event) => {
      event.preventDefault();
      if (!question.trim()) return;
      const reply = negotiationReply(loan, lang, question);
      setResponse(reply.text || t.unsure);
      setAsked([...new Set([...asked, ...reply.asked])]);
      setQuestion("");
    }}>
      <strong>{{ en: "Fictional agent", hi: "काल्पनिक एजेंट", mr: "काल्पनिक एजंट" }[lang]}</strong>
      <p className="fine">{t.typeSub}</p>
      <div role="status">
        <p>{response}</p>
        <p className="fine">{own.count.replace("{n}", String(asked.length))}</p>
        <p>{next ? <>{{ en: "Try asking", hi: "पूछकर देखें", mr: "विचारून पाहा" }[lang]} {t.try[next]}</> : t.real}</p>
      </div>
      <label>
        {t.say}
        <input value={question} onChange={(e) => setQuestion(e.target.value)} autoComplete="off" maxLength={300} />
      </label>
      <button className="plain" disabled={!question.trim()}>{t.type}</button>
    </form>
  );
}
