import { useEffect, useRef, useState } from "react";
import { compareText } from "@/lib/compare-text";
import { paperText, readPage } from "@/lib/loan-paper";
import { readOffer, type Offer } from "@/lib/own-offer";
import { ownOfferText } from "@/lib/own-offer-text";
import { ASKS } from "@/lib/practice-call";
import type { SummaryLang } from "@/lib/summary-view";
import { errorText } from "@/lib/ui-text";
import type { ErrorCode } from "@/lib/view";

/** Where somebody adds the terms they were given. Pasted text is read here in the browser and goes nowhere. */
export function OwnOffer({ lang, paper, onPaper, onStart, onBack }: {
  lang: SummaryLang; paper: string; onPaper: (paper: string) => void; onStart: (offer: Offer) => void; onBack: () => void;
}) {
  const [isReading, setReading] = useState(false);
  const [problem, setProblem] = useState<ErrorCode | null>(null);
  const upload = useRef<AbortController | null>(null);
  const t = ownOfferText[lang];
  const offer = readOffer(paper);

  useEffect(() => () => upload.current?.abort(), []);

  async function addFiles(files: readonly File[]) {
    if (files.length === 0) return;
    const controller = new AbortController();
    upload.current = controller;
    setProblem(null);
    setReading(true);
    const pages: string[] = [];
    for (const file of files) {
      const reply = await readPage(file, controller.signal);
      if (controller.signal.aborted) return;
      if ("error" in reply) {
        setProblem(reply.error);
        break;
      }
      pages.push(reply.text);
    }
    setReading(false);
    if (pages.length > 0) onPaper([paper === t.example ? "" : paper, ...pages].filter(Boolean).join("\n"));
  }

  return (
    <section className="own-offer">
      <label htmlFor="own-offer">{t.paper}</label>
      <p className="fine" id="own-offer-privacy">{paperText[lang].privacy}</p>
      <textarea id="own-offer" aria-describedby="own-offer-privacy" rows={7} value={paper} disabled={isReading} autoFocus autoComplete="off" spellCheck={false}
        onChange={(event) => { setProblem(null); onPaper(event.target.value); }} />
      <div className="tools">
        <label className="plain pick" data-off={isReading || undefined}>
          <input type="file" accept="image/*,application/pdf" multiple disabled={isReading} onChange={(event) => {
            void addFiles([...(event.target.files ?? [])]);
            event.target.value = "";
          }} />
          <span>{isReading ? compareText[lang].reading : compareText[lang].add}</span>
        </label>
        {!paper.trim() && <button className="link" disabled={isReading} onClick={() => onPaper(t.example)}>{t.tryExample}</button>}
      </div>
      {problem && <p className="note" role="alert">{compareText[lang].errors[problem] ?? errorText[lang][problem]}</p>}
      <p role="status">{paper.trim() && !isReading && (offer ? t.found.replace("{n}", String(ASKS.filter((ask) => offer.facts[ask]).length)) : t.none)}</p>
      {paper === t.example && <p className="fine">{t.isExample}</p>}
      <div className="tools">
        <button className="primary" disabled={!offer || isReading} onClick={() => { if (offer) onStart(offer); }}>{t.start}</button>
        <button className="link" onClick={onBack}>{t.back}</button>
      </div>
    </section>
  );
}
