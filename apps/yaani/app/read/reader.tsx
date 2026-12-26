"use client";

import { useEffect, useRef, useState } from "react";
import { compareText } from "@/lib/compare-text";
import { readPage } from "@/lib/loan-paper";
import { savedLang, saveLang } from "@/lib/saved-lang";
import { summaryText } from "@/lib/summary-text";
import type { SummaryLang } from "@/lib/summary-view";
import { errorText } from "@/lib/ui-text";
import type { ErrorCode } from "@/lib/view";
import { FilePick, ToolHeader } from "../tool";

const copy = {
  en: {
    title: "What could these terms cost you?",
    lead: "Hear the key points and see the exact lines. If there are enough clear terms, you can try a practice question.",
    label: "Paste your terms", go: "Explain these terms", edit: "Edit terms", clear: "Clear text",
    privacy: "Remove names, account numbers and other personal details first. When you press Explain, Yaani sends the text to Sarvam. A photo or PDF goes to Yaani, and may go to Sarvam to be read. Yaani doesn’t save either.",
    long: "This is too long. Paste a shorter section.",
  },
  hi: {
    title: "इन शर्तों से आपको कितना खर्च आ सकता है?",
    lead: "ज़रूरी बातें सुनें और मूल पंक्तियाँ देखें। अगर काफ़ी शर्तें साफ़ हैं, तो आप अभ्यास के लिए एक सवाल का जवाब भी दे सकते हैं।",
    label: "अपनी शर्तें यहाँ पेस्ट करें", go: "शर्तें समझाएँ", edit: "शर्तें बदलें", clear: "सब मिटाएँ",
    privacy: "पहले नाम, खाता नंबर और बाकी निजी जानकारी हटा दें। ‘शर्तें समझाएँ’ दबाने पर यानी ये शर्तें Sarvam को भेजता है। फ़ोटो या PDF पढ़ने के लिए यानी के पास जाती है, और ज़रूरत हो तो Sarvam के पास भी। यानी इनमें से कुछ भी सेव नहीं करता।",
    long: "यह बहुत लंबा है। छोटा हिस्सा पेस्ट करें।",
  },
  mr: {
    title: "या अटींमुळे तुम्हाला किती खर्च येऊ शकतो?",
    lead: "महत्त्वाचे मुद्दे ऐका आणि मूळ ओळी पाहा. पुरेशा अटी स्पष्ट असतील तर सरावासाठी प्रश्नाचं उत्तरही देता येईल.",
    label: "तुमच्या अटी इथे पेस्ट करा", go: "अटी समजावून सांगा", edit: "अटी बदला", clear: "सगळं पुसा",
    privacy: "आधी नाव, खाते क्रमांक आणि इतर वैयक्तिक माहिती काढा. ‘अटी समजावून सांगा’ दाबल्यावर यानी हा मजकूर Sarvam कडे पाठवतं. फोटो किंवा PDF वाचण्यासाठी यानीकडे जाते, आणि गरज असेल तर Sarvam कडेही. यानी यातलं काहीही साठवत नाही.",
    long: "हा मजकूर खूप मोठा आहे. छोटा भाग पेस्ट करा.",
  },
};

export function Reader({ limit }: { limit: number }) {
  const [lang, setLang] = useState<SummaryLang>("en");
  const [text, setText] = useState("");
  const [reading, setReading] = useState(false);
  const [isAdding, setAdding] = useState(false);
  const [badFile, setBadFile] = useState<ErrorCode | null>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const t = copy[lang];
  const terms = text.trim();
  const tooLong = terms.length > limit;

  useEffect(() => { setLang(savedLang()); }, []);

  useEffect(() => {
    const panel = frame.current;
    if (!reading || !panel) return;
    const origin = location.origin;
    let sent = false;
    function receive(event: MessageEvent) {
      if (event.origin !== origin || !panel?.contentWindow || event.source !== panel.contentWindow || event.data?.source !== "yaani-summary") return;
      if (event.data.type === "ready" && !sent) {
        sent = true;
        panel.contentWindow.postMessage({ source: "yaani-page", type: "text", kind: "page", text: terms }, origin);
      }
      if (event.data.type === "close") setReading(false);
    }
    function syncLanguage() { setLang(savedLang()); }
    window.addEventListener("storage", syncLanguage);
    window.addEventListener("message", receive);
    panel.src = "/summary?" + new URLSearchParams({ o: origin, pasted: "1" });
    panel.focus();
    return () => {
      window.removeEventListener("message", receive);
      window.removeEventListener("storage", syncLanguage);
      input.current?.focus();
    };
  }, [reading, terms]);

  /** A photo's words go under what is already there, where the person can check them first. */
  async function add(file: File) {
    setAdding(true);
    setBadFile(null);
    const page = await readPage(file);
    setAdding(false);
    if ("error" in page) setBadFile(page.error);
    else setText((before) => [before.trimEnd(), page.text].filter(Boolean).join("\n"));
  }

  function clear() {
    setReading(false);
    setBadFile(null);
    setText("");
    input.current?.focus();
  }

  return (
    <div className="tool reader" lang={lang}>
      {reading ? (
        <main className="review">
          <div className="tools">
            <button className="link" onClick={() => setReading(false)}>{t.edit}</button>
            <button className="link" onClick={clear}>{t.clear}</button>
          </div>
          <iframe ref={frame} title={t.go} allow="autoplay; microphone" />
        </main>
      ) : (
        <>
          <ToolHeader lang={lang} label={summaryText[lang].language} disabled={false} onChoose={(next) => { setLang(next); saveLang(next); }} />
          <main className="site">
            <h1>{t.title}</h1>
            <p className="lead">{t.lead}</p>
            <div className="loan-paper">
              <label htmlFor="terms">{t.label}</label>
              <p id="privacy">{t.privacy}</p>
              <textarea id="terms" ref={input} rows={7} autoComplete="off" spellCheck={false} aria-describedby="privacy" value={text} onChange={(event) => setText(event.target.value)} />
              <FilePick label={compareText[lang].add} reading={compareText[lang].reading} isReading={isAdding} disabled={isAdding} onPick={(file) => void add(file)} />
              {badFile && <p className="note" role="alert">{compareText[lang].errors[badFile] ?? errorText[lang][badFile]}</p>}
              {tooLong && <p className="note" role="alert">{t.long}</p>}
              <div className="tools">
                <button className="primary go" disabled={!terms || tooLong || isAdding} onClick={() => setReading(true)}>{t.go}</button>
                {text && <button className="link" onClick={clear}>{t.clear}</button>}
              </div>
            </div>
          </main>
        </>
      )}
    </div>
  );
}
