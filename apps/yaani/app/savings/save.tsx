"use client";
import { useState } from "react";
import { append, today } from "@/lib/savings";
import type { SummaryLang } from "@/lib/summary-view";
export function Save({ amount, lang, kind }: { amount: number; lang: SummaryLang; kind: "comparison" | "charge" }) {
  const [message, set] = useState("");
  const tr = (en: string, hi: string, mr: string) => ({ en, hi, mr })[lang];
  return (
    <div>
      <button
        className="link"
        onClick={() => {
          try {
            set(
              append({ kind, paise: Math.round(amount * 100), date: today() })
                ? tr("Saved", "सहेजा", "जतन केले")
                : tr("Already saved today", "आज सहेजा है", "आज जतन केले आहे"),
            );
          } catch {
            set(tr("Cannot save on this device.", "सहेज नहीं सके।", "जतन झाले नाही."));
          }
        }}
      >
        {tr(
          "Save amount and date on this device",
          "इस डिवाइस पर रकम और तारीख सहेजें",
          "या डिव्हाइसवर रक्कम आणि तारीख जतन करा",
        )}
      </button>{" "}
      <span role="status">{message}</span> · <a href="/savings">{tr("My records", "मेरे रिकॉर्ड", "माझ्या नोंदी")}</a>
    </div>
  );
}
