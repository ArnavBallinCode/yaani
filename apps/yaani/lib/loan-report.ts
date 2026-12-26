import { extractLoan } from "./loan-extract";
import { loanText, money } from "./loan-text";
import type { PricedLoan } from "./loan-view";
import type { SummaryLang } from "./summary-view";

const required = ["borrowed", "received", "instalment", "months"] as const;
type Field = (typeof required)[number];
export interface ReportData {
  lang: SummaryLang;
  entered: Record<Field, number> & { told: number | null; listed: number | null };
  priced: PricedLoan;
  letter: string;
  isSample: boolean;
  sources: Partial<Record<Field, string>>;
}

export const statuses = ["blank", "draft", "waiting", "reply", "resolved"] as const;
export interface FollowUp {
  status: (typeof statuses)[number];
  date: string;
}
export const initialFollowUp: FollowUp = { status: "blank", date: "" };

export const reportText = {
  en: {
    title: "Keep a copy", download: "Download loan report (.txt)",
    hint: "The file includes your figures, source lines, costs, draft letter and any follow-up you add. Keep it private. Yaani doesn't save or send your follow-up or set reminders.",
    inputs: "Loan figures", manual: "Entered manually", source: "Source line", missing: "Not provided",
    letter: "Draft letter", follow: "Follow-up", date: "Follow-up date (optional)", status: "Status (optional)",
    options: { blank: "Choose a status", draft: "Letter drafted", waiting: "Waiting for a reply", reply: "Reply received", resolved: "Resolved" },
  },
  hi: {
    title: "एक कॉपी अपने पास रखें", download: "लोन की रिपोर्ट डाउनलोड करें (.txt)",
    hint: "फ़ाइल में आपके आँकड़े, काग़ज़ की पंक्तियाँ, ख़र्च, चिट्ठी का मसौदा और आगे की तारीख़ व स्थिति होंगी। इसे निजी रखें। Yaani तारीख़ और स्थिति न सहेजती है, न भेजती है और न ही याद दिलाती है।",
    inputs: "लोन के आँकड़े", manual: "ख़ुद भरा", source: "काग़ज़ की पंक्ति", missing: "नहीं दिया",
    letter: "चिट्ठी का मसौदा", follow: "आगे की कार्रवाई", date: "अगली तारीख़ (वैकल्पिक)", status: "स्थिति (वैकल्पिक)",
    options: { blank: "स्थिति चुनें", draft: "चिट्ठी तैयार है", waiting: "जवाब का इंतज़ार है", reply: "जवाब मिल गया", resolved: "मामला सुलझ गया" },
  },
  mr: {
    title: "एक प्रत जवळ ठेवा", download: "कर्जाचा अहवाल डाउनलोड करा (.txt)",
    hint: "फाइलमध्ये तुमचे आकडे, कागदावरील ओळी, खर्च, पत्राचा मसुदा आणि पाठपुराव्याची तारीख व स्थिती असेल. ती खाजगी ठेवा. Yaani तारीख व स्थिती जतन करत नाही, पाठवत नाही किंवा आठवण करून देत नाही.",
    inputs: "कर्जाचे आकडे", manual: "स्वतः भरले", source: "कागदावरील ओळ", missing: "दिलेली नाही",
    letter: "पत्राचा मसुदा", follow: "पाठपुरावा", date: "पाठपुराव्याची तारीख (ऐच्छिक)", status: "स्थिती (ऐच्छिक)",
    options: { blank: "स्थिती निवडा", draft: "पत्र तयार आहे", waiting: "उत्तराची वाट पाहत आहे", reply: "उत्तर मिळाले", resolved: "प्रश्न सुटला" },
  },
};

// Preserve paise in the inputs. The calculator rounds only the results to whole rupees.
const amount = (value: number) => `₹${value.toLocaleString("en-IN", { maximumFractionDigits: 20 })}`;

export function loanReport({ lang, entered, priced, letter, isSample, sources }: ReportData, follow = initialFollowUp): string {
  const t = loanText[lang];
  const r = reportText[lang];
  const { cost } = priced;
  const figures = ([...required, "told", "listed"] as const).map((field) => {
    const value = entered[field];
    const label = t.fields[field][0];
    if (value === null) return `${label} — ${r.missing}`;
    const shown = field === "months" ? value : field === "told" ? `${value}%` : amount(value);
    const row = `${label} — ${shown}`;
    if (isSample) return row;
    if (field !== "told" && field !== "listed") {
      const line = sources[field];
      const match = line && extractLoan(line)[field];
      if (match && match.value === value) return `${row}\n  ${r.source} “${match.line}”`;
    }
    return `${row} (${r.manual})`;
  });
  return [
    `Yaani — ${t.title}`,
    ...(isSample ? [t.sampleNote] : []),
    "", r.inputs, ...figures,
    "", t.sum,
    `${t.rows.paid} — ${money(cost.paid)}`,
    `${t.rows.cost} — ${money(cost.cost)}`,
    `APR — ${cost.rate}%`,
    ...priced.lines.map(({ text }) => text),
    t.checked,
    "", r.letter, letter,
    ...(follow.status === "blank" && !follow.date ? [] : [
      "", r.follow,
      ...(follow.status === "blank" ? [] : [r.options[follow.status]]),
      ...(follow.date ? [`${r.date} — ${follow.date}`] : []),
    ]),
    "",
  ].join("\n");
}
