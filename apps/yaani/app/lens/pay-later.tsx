import { useState } from "react";
import { readLoanInput } from "@/lib/loan-input";
import { money } from "@/lib/loan-text";
import { payLater } from "@/lib/savings";
import type { SummaryLang } from "@/lib/summary-view";
import { Save } from "../savings/save";
export function PayLater({ lang }: { lang: SummaryLang }) {
  const [data, set] = useState(["", "", "", "", ""]);
  const labels = {
    en: ["Cash price", "Down payment", "Separate fees", "EMI", "Payments"],
    hi: ["नकद कीमत", "पहला भुगतान", "अलग शुल्क", "किस्त", "कुल किस्तें"],
    mr: ["रोख किंमत", "आगाऊ रक्कम", "वेगळे शुल्क", "हप्ता", "एकूण हप्ते"],
  }[lang];
  const numbers = data.map((s, i) => readLoanInput(s, lang, i === 4 ? "months" : "received") ?? NaN);
  const result = payLater(numbers[0]!, numbers[1]!, numbers[2]!, numbers[3]!, numbers[4]!);
  const tr = (en: string, hi: string, mr: string) => ({ en, hi, mr })[lang];
  return (
    <article>
      <h2>{tr("Is zero-cost EMI actually free?", "क्या बिना ब्याज की किस्त मुफ़्त है?", "बिनव्याजी हप्ता खरंच मोफत आहे का?")}</h2>
      <p>
        {tr(
          "Use confirmed amounts. Count each fee once. Enter 0 if none.",
          "पुष्ट राशि भरें। शुल्क एक बार गिनें। न हो तो 0।",
          "तपासलेली रक्कम भरा. शुल्क एकदाच मोजा. नसल्यास 0.",
        )}
      </p>
      <div className="fields">
      {labels.map((label, i) => (
        <label key={i}>
          {label}
          {i < 4 ? " (₹)" : ""}
          <input
            inputMode={i === 4 ? "numeric" : "decimal"}
            value={data[i]}
            onChange={(e) => set(data.map((v, k) => (k === i ? e.target.value : v)))}
          />
        </label>
      ))}
      </div>
      {result ? (
        <>
          <p>
            {money(numbers[1]!)} + {money(numbers[2]!)} + {money(numbers[3]!)} × {numbers[4]} = {money(result.paid)}
          </p>
          <strong role="status">
            {tr("Difference from cash price", "नकद कीमत से अंतर", "रोख किमतीपासून फरक")}{" "}
            <mark>
              {result.difference > 0 ? "+" : ""}
              {money(result.difference)}
            </mark>
          </strong>
          <Save key={result.difference} amount={Math.abs(result.difference)} kind="comparison" lang={lang} />
        </>
      ) : (
        <p>
          {tr(
            "Enter all five values and a whole number of payments.",
            "सभी मान और पूरी किस्तों की संख्या भरें।",
            "सर्व रकमा आणि पूर्ण हप्ते भरा.",
          )}
        </p>
      )}
    </article>
  );
}
