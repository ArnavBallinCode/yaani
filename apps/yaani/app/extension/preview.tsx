"use client";

import { useState } from "react";
import type { SummaryLang } from "@/lib/summary-view";
import { PageCheck } from "../summary/check";
import styles from "./preview.module.css";

// Authored example. Never forwarded to a speech service or a site's Agree button.
const points = [
  {
    quote: "Payments already made are non-refundable.",
    lines: {
      en: { text: "You cannot get a refund for past payments." },
      hi: { text: "जो पैसे आप दे चुके हैं, वे वापस नहीं मिलेंगे।" },
      mr: { text: "आधी भरलेले पैसे परत मिळणार नाहीत." },
    },
  },
  {
    quote: "Your subscription renews automatically every month.",
    lines: {
      en: { text: "Your plan renews each month without asking again." },
      hi: { text: "हर महीने आपका प्लान अपने आप फिर शुरू होगा।" },
      mr: { text: "दर महिन्याला तुमचा प्लॅन आपोआप पुन्हा सुरू होईल." },
    },
  },
];

export function Preview({ lang, title }: { lang: SummaryLang; title: string }) {
  const [marked, highlight] = useState<string | null>(null);
  return (
    <section className={styles.preview} aria-label={title}>
      <div className={styles.paper}>
        <strong>{title}</strong>
        <ol lang="en">{points.map(({ quote }) => (
          <li key={quote}>{quote === marked ? <mark>{quote}</mark> : quote}</li>
        ))}</ol>
      </div>
      <div className={styles.panel}>
        <PageCheck points={points} lang={lang} quiet={() => {}} highlight={highlight}>
          {() => null}
        </PageCheck>
      </div>
    </section>
  );
}
