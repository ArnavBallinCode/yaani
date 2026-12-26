"use client";

import { useEffect, useRef, useState } from "react";
import type { SummaryLang } from "@/lib/summary-view";
import { replayFee, type LiveResult } from "./replay";
import s from "./proof.module.css";

const copy = {
  en: {
    done: "Live check complete", waiting: "Finishing the previous recording…",
    run: "Check this recording live", note: "Sends just the sample to Sarvam. No microphone. Stops after this question.",
    start: "Opening a sample loan…", checking: "Checking the recording…", heard: "Saaras heard", live: "Live result",
    passed: "Fee check passed", held: "Yaani asked again", confirm: "Yaani asked for confirmation", changed: "This differs from the saved result.",
    error: "Live check unavailable. The saved result is still above.", retry: "Try again", type: "Type an answer instead",
  },
  hi: {
    done: "जाँच पूरी हुई", waiting: "पिछली रिकॉर्डिंग की जाँच हो रही है…",
    run: "इसी रिकॉर्डिंग को अभी जाँचें", note: "सिर्फ़ ये नमूना Sarvam को जाएगा। माइक की ज़रूरत नहीं। जाँच इस सवाल पर रुकती है।",
    start: "नमूना लोन खुल रहा है…", checking: "रिकॉर्डिंग की जाँच हो रही है…", heard: "Saaras ने सुना", live: "अभी का नतीजा",
    passed: "फ़ीस का जवाब सही था", held: "Yaani ने फिर पूछा", confirm: "Yaani ने पुष्टि माँगी", changed: "ये नतीजा ऊपर के नतीजे से अलग है।",
    error: "अभी जाँच नहीं हो पाई। पिछला नतीजा ऊपर है।", retry: "फिर कोशिश करें", type: "खुद लिखकर जवाब दें",
  },
  mr: {
    done: "तपासणी पूर्ण झाली", waiting: "आधीचं रेकॉर्डिंग तपासत आहोत…",
    run: "हे रेकॉर्डिंग आत्ता तपासा", note: "फक्त हा नमुना Sarvam कडे जातो. माइक लागत नाही. तपासणी या प्रश्नावर थांबते.",
    start: "नमुना कर्ज उघडत आहे…", checking: "रेकॉर्डिंग तपासत आहोत…", heard: "Saaras ने ऐकलं", live: "आत्ताचा निकाल",
    passed: "फीचं उत्तर बरोबर होतं", held: "Yaani ने पुन्हा विचारलं", confirm: "Yaani ने खात्री करायला सांगितलं", changed: "हा निकाल वरच्या निकालापेक्षा वेगळा आहे.",
    error: "आत्ता तपासता आलं नाही. आधीचा निकाल वर आहे.", retry: "पुन्हा प्रयत्न करा", type: "स्वतः लिहून उत्तर द्या",
  },
};

type State = "start" | "checking" | "error" | LiveResult;
type Props = { lang: SummaryLang; id: string; loan: number; expected: boolean };

export function LiveCheck({ lang, id, loan, expected }: Props) {
  const t = copy[lang];
  const [runs, setRuns] = useState<Record<string, State>>({});
  const current = useRef<AbortController | null>(null);
  const state = runs[id];
  const result = typeof state === "object" ? state : null;
  const busy = state === "start" || state === "checking";
  // Keep completed examples in memory for this visit. Stop any pending request on exit.
  useEffect(() => () => current.current?.abort(), []);
  async function run() {
    if (result || current.current) return;
    const controller = new AbortController();
    current.current = controller;
    const update = (value: State) => setRuns(old => ({ ...old, [id]: value }));
    update("start");
    const timer = setTimeout(() => controller.abort(), 35000);
    try {
      update(await replayFee(lang, id, loan, location.origin, controller.signal, () => update("checking")));
    } catch {
      update("error");
    } finally {
      clearTimeout(timer);
      current.current = null;
    }
  }
  const pending = Object.values(runs).some(value => value === "start" || value === "checking");
  return (
    <div className={s.live}>
      <button type="button" onClick={run} aria-disabled={!!result || pending} aria-describedby="sample-note">
        {result ? t.done : state === "error" ? t.retry : t.run}
      </button>
      <span id="sample-note" className={s.note}>{t.note}</span>
      <div role="status" aria-atomic="true">
        {busy && <p>{t[state]}</p>}
        {pending && !busy && !result && <p>{t.waiting}</p>}
        {state === "error" && <p>{t.error} <a href="/demo/loan">{t.type} →</a></p>}
        {result && <>
          <p><strong>{t.heard}</strong> <q>{result.heard}</q></p>
          <p><strong>{t.live} · {t[result.decision]}</strong> {result.decision !== (expected ? "passed" : "held") && t.changed}</p>
        </>}
      </div>
    </div>
  );
}
