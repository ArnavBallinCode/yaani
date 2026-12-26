"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { measure, orderFor, sheet, STUDY_ID, studyFile, topics, type Order, type Score } from "@/lib/impact";
import { money } from "@/lib/loan-text";
import { savedLang } from "@/lib/saved-lang";
import { LANG_NAMES, SUMMARY_LANGS, type SummaryLang } from "@/lib/summary-view";
import { Menu } from "../menu";
import "../tool.css";
import "./impact.css";

type Step =
  | { phase: "intro" }
  | { phase: "before"; order: Order; start: number }
  | { phase: "lesson"; order: Order; before: Score }
  | { phase: "after"; order: Order; before: Score; start: number }
  | { phase: "result"; order: Order; before: Score; after: Score };

export default function Impact() {
  const [step, setStep] = useState<Step>({ phase: "intro" });
  const [lang, choose] = useState<SummaryLang>("en");
  const heading = useRef<HTMLHeadingElement>(null);
  const tr = (en: string, hi: string, mr: string) => ({ en, hi, mr })[lang];
  const clear = () => setStep({ phase: "intro" });
  useEffect(() => {
    choose(savedLang());
    window.addEventListener("pagehide", clear);
    return () => window.removeEventListener("pagehide", clear);
  }, []);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [step.phase]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (step.phase !== "before" && step.phase !== "after") return;
    const score = measure(sheet(step.order, step.phase), new FormData(event.currentTarget), (performance.now() - step.start) / 1000);
    if (!score) return;
    const { order } = step;
    setStep(step.phase === "before" ? { phase: "lesson", order, before: score } : { phase: "result", order, before: step.before, after: score });
  }

  const before = tr("Before", "पहले", "आधी"), after = tr("After", "बाद में", "नंतर");
  const review = step.phase === "lesson" || step.phase === "result";
  const titles = {
    intro: tr("Can a short explanation help you compare loans?", "क्या थोड़ी सी समझाइश से लोन की तुलना आसान होती है?", "थोडं समजावून सांगितल्याने कर्जांची तुलना सोपी होते का?"),
    before: tr("First pair of offers", "पहले दो प्रस्ताव", "पहिल्या दोन ऑफर"),
    lesson: tr("How to read these offers", "ये प्रस्ताव कैसे पढ़ें", "या ऑफर कशा वाचायच्या"),
    after: tr("Now try a different pair", "अब दो नए प्रस्ताव देखिए", "आता दोन नव्या ऑफर पाहा"),
    result: tr("Your two rounds", "आपके दोनों दौर", "तुमच्या दोन्ही फेऱ्या"),
  };

  function exercise(order: Order) {
    const { terms: { loan, fee, late, a, b }, questions } = sheet(order, step.phase === "result" || step.phase === "after" ? "after" : "before");
    const lines = {
      credit: tr(`A fee of ${money(fee)} is deducted from the ${money(loan)} loan before payment.`, `${money(loan)} के लोन में से ${money(fee)} फ़ीस काटकर पैसे दिए जाएँगे।`, `${money(loan)} च्या कर्जातून ${money(fee)} फी कापून पैसे दिले जातील.`),
      late: tr(`Each missed payment costs ${money(late)} extra.`, `हर छूटी किस्त पर ${money(late)} अलग से लगेंगे।`, `प्रत्येक चुकलेल्या हप्त्यासाठी ${money(late)} जास्त द्यावे लागतील.`),
      cheaper: [a, b].map(([emi, n], i) => `${i ? "B" : "A"} · ${n} ${tr("monthly payments of", "मासिक किस्तें, हर एक", "मासिक हप्ते, प्रत्येकी")} ${money(emi)}`).join("\n"),
    };
    const prompts = {
      credit: tr("How much reaches your bank?", "खाते में कितने आएँगे?", "खात्यात किती येतील?"),
      late: tr("You miss two payments. How much extra do you owe?", "दो किस्तें छूट गईं। कितना अलग से देना होगा?", "दोन हप्ते चुकले. किती जास्त द्यावे लागेल?"),
      cheaper: tr("If you pay on time, which costs less overall?", "समय पर चुकाने पर कौन सा कुल मिलाकर सस्ता है?", "वेळेवर फेडल्यास एकूण कोणतं स्वस्त आहे?"),
    };
    const lesson = {
      credit: tr("Subtract the fee first.", "पहले फ़ीस घटाएँ।", "आधी फी वजा करा."),
      late: tr("Count the charge twice.", "शुल्क दो बार जोड़ें।", "शुल्क दोनदा मोजा."),
      cheaper: tr(
        "For each offer, multiply the monthly payment by the number of months. Compare the two totals.",
        "हर प्रस्ताव में मासिक किस्त की रकम को महीनों की संख्या से गुणा करें। फिर दोनों के कुल भुगतान की तुलना करें।",
        "प्रत्येक ऑफरसाठी मासिक हप्त्याची रक्कम आणि महिन्यांची संख्या यांचा गुणाकार करा. मग दोन्ही एकूण रकमांची तुलना करा.",
      ),
    };
    return (
      <form className="stage" key={step.phase} onSubmit={submit} autoComplete="off">
        <p>{tr("Both offers have the same loan amount, fee and late charge. There are no other costs.", "दोनों में लोन, फ़ीस और देरी का शुल्क एक जैसे हैं। कोई और खर्च नहीं है।", "दोन्हींत कर्ज, फी आणि उशिराचं शुल्क सारखं आहे. इतर खर्च नाहीत.")}</p>
        {topics.map(topic => {
          const { answer, working, options } = questions[topic];
          return (
            <fieldset key={topic}>
              <legend>{prompts[topic]}</legend>
              <blockquote>{lines[topic]}</blockquote>
              {review ? (
                <div>
                  <p>{lesson[topic]}</p>
                  <strong>{working}</strong>
                  {topic === "cheaper" && <p>{tr("Lower total", "कम कुल भुगतान", "कमी एकूण रक्कम")} · <mark>{answer}</mark></p>}
                </div>
              ) : (
                <div className="study-options">
                  {[...options, "?"].map(value => (
                    <label key={value}><input type="radio" name={topic} value={value} required />{value === "?" ? tr("Not sure", "पता नहीं", "माहित नाही") : value}</label>
                  ))}
                </div>
              )}
            </fieldset>
          );
        })}
        {!review && <>
          <label><input type="checkbox" name="assisted" />{tr("Someone helped me this round", "इस दौर में किसी ने मेरी मदद की", "या फेरीत मला कोणीतरी मदत केली")}</label>
          <button className="primary">{step.phase === "before" ? titles.lesson : titles.result}</button>
        </>}
      </form>
    );
  }

  return (
    <div lang={lang} className="tool study">
      <header className="site nav">
        <a className="wordmark" href="/"><mark>yaani</mark></a>
        {step.phase === "intro" && <div className="tongues" role="group" aria-label="Language">
          {SUMMARY_LANGS.map(code => <button key={code} lang={code} aria-pressed={lang === code} onClick={() => choose(code)}>{LANG_NAMES[code]}</button>)}
        </div>}
        <Menu lang={lang} />
      </header>
      <main className="site">
        <span className="label">{tr("Voluntary study · Fictional loans", "स्वैच्छिक अध्ययन · काल्पनिक लोन", "ऐच्छिक अभ्यास · काल्पनिक कर्जे")}</span>
        <h1 tabIndex={-1} ref={heading}>{titles[step.phase]}</h1>
        {step.phase === "intro" ? <>
          <p className="lead">{tr("Compare two offers, see how the numbers work, then try two new offers. There are three questions each time.", "दो प्रस्तावों की तुलना करें, हिसाब समझें और फिर दो नए प्रस्ताव देखें। हर बार तीन सवाल हैं।", "दोन ऑफरची तुलना करा, हिशेब समजून घ्या आणि मग दोन नव्या ऑफर पाहा. प्रत्येक वेळी तीन प्रश्न आहेत.")}</p>
          <p>{tr("Your scores, time taken and whether you had help stay in this tab. Nothing is sent. You can stop and erase them anytime or download a summary to share yourself.", "आपके अंक, समय और मदद ली या नहीं, इसी टैब में रहते हैं। कुछ नहीं भेजा जाता। कभी भी रोककर मिटा सकते हैं या अंत में सारांश डाउनलोड करके खुद साझा कर सकते हैं।", "तुमचे गुण, लागलेला वेळ आणि मदत घेतली का हे याच टॅबमध्ये राहतं. काहीही पाठवलं जात नाही. कधीही थांबून मिटवा किंवा शेवटी सारांश डाउनलोड करून स्वतः पाठवा.")}</p>
          <button className="primary" onClick={() => setStep({ phase: "before", order: orderFor(new URLSearchParams(location.search).get("order")), start: performance.now() })}>
            {tr("I agree to take part", "मैं भाग लेने के लिए सहमत हूँ", "मी सहभागी होण्यास तयार आहे")}
          </button>
          <a href="/">{tr("Leave the study", "अध्ययन छोड़ें", "अभ्यासातून बाहेर पडा")}</a>
        </> : <>
          {step.phase === "result" && <>
            <dl className="facts">
              {([["before", before], ["after", after]] as const).map(([key, label]) => (
                <div key={key} data-main="">
                  <dt>{label} · {step[key].seconds} {tr("seconds", "सेकंड", "सेकंद")}</dt>
                  <dd>{step[key].correct} / {topics.length}</dd>
                </div>
              ))}
            </dl>
            <p>{tr("These are your scores on two different examples. They don’t measure money saved.", "ये दो अलग उदाहरणों पर आपके अंक हैं। इनसे पैसों की बचत नहीं मापी गई।", "हे दोन वेगळ्या उदाहरणांवरचे तुमचे गुण आहेत. यातून पैशांची बचत मोजलेली नाही.")}</p>
            <p className="fine">{tr("The file includes the language, order, outcome of each question, scores, time and help received.", "फ़ाइल में भाषा, क्रम, हर सवाल का नतीजा, अंक, समय और मदद की जानकारी है।", "फाइलमध्ये भाषा, क्रम, प्रत्येक प्रश्नाचा निकाल, गुण, वेळ आणि घेतलेली मदत आहे.")}</p>
            <a download={`${STUDY_ID}.json`} href={`data:application/json;charset=utf-8,${encodeURIComponent(studyFile(lang, step.order, step.before, step.after))}`}>
              {tr("Download my score summary", "अपने अंकों का सारांश डाउनलोड करें", "गुणांचा सारांश डाउनलोड करा")}
            </a>
            <h2>{tr("How the second pair works", "दूसरे दौर का हिसाब", "दुसऱ्या फेरीचा हिशेब")}</h2>
          </>}
          {exercise(step.order)}
          {step.phase === "lesson" && <button className="primary" onClick={() => setStep({ phase: "after", order: step.order, before: step.before, start: performance.now() })}>{titles.after}</button>}
          <button className="link" onClick={clear}>{tr("Stop and erase this session", "रोकें और इस सत्र को मिटाएँ", "थांबा आणि हे सत्र मिटवा")}</button>
        </>}
        <p className="note">{tr("Need help? Ask the person running this study or someone you trust to read with you.", "मदद चाहिए? अध्ययन कराने वाले या किसी भरोसेमंद व्यक्ति से साथ पढ़ने को कहें।", "मदत हवी आहे? अभ्यास घेणाऱ्या किंवा विश्वासू व्यक्तीला तुमच्यासोबत वाचायला सांगा.")}</p>
      </main>
    </div>
  );
}
