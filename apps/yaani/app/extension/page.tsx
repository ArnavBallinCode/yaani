import { homeText } from "@/lib/home-text";
import { siteLang } from "@/lib/site-lang";
import { SiteLangs } from "../langs";
import { Preview } from "./preview";
import styles from "./preview.module.css";

export const metadata = {
  title: "Try Yaani for Chrome | Which clause matters?",
  description: "Try the extension’s self-check on a fictional subscription, then take Yaani to a page you choose.",
};

export default async function Extension() {
  const { lang } = await siteLang();
  const t = homeText[lang];
  const tr = (en: string, hi: string, mr: string) => ({ en, hi, mr })[lang];
  return (
    <div className="site" lang={lang}>
      <header className="nav">
        <a className="wordmark" href="/"><mark>yaani</mark></a>
        <SiteLangs lang={lang} label={t.language} />
      </header>
      <main className={styles.page}>
        <p className={styles.kicker}>Yaani / Chrome</p>
        <h1>{tr("You read the terms. Can you use them?", "शर्तें पढ़ लीं। अब समझ में आईं?", "अटी वाचल्या. आता त्या समजल्या का?")}</h1>
        <p>{tr("Pick the clause that matters in a new situation. Try the Chrome extension’s self-check on two sample terms without installing anything.",
          "ये दो पंक्तियाँ पढ़िए। फिर चुनिए कि नई स्थिति में कौन सी काम आएगी। यह एक्सटेंशन की असली जाँच है, पहले से तैयार उदाहरण के साथ। इंस्टॉल करने की ज़रूरत नहीं है।",
          "या दोन ओळी वाचा. मग नवीन प्रसंगात कोणती ओळ लागू होते ते निवडा. ही एक्स्टेन्शनची खरी चाचणी आहे, आधीच तयार केलेल्या उदाहरणासह. इंस्टॉल करण्याची गरज नाही.")}</p>
        <Preview key={lang} lang={lang} title={tr("Fictional music subscription", "काल्पनिक संगीत सदस्यता", "काल्पनिक संगीत सदस्यत्व")} />
        <section className={styles.install} id="install">
          <h2>{t.extension}</h2>
          <p>{tr("On a web page with selectable terms, click Yaani or select a passage and right-click “Explain with Yaani”. Hear the explanation and check the highlighted source.",
            "वेब पेज पर Yaani दबाएँ या कुछ शर्तें चुनकर राइट-क्लिक करें और “Explain with Yaani” चुनें। समझें और मूल लाइन देखें।",
            "वेब पानावर Yaani दाबा किंवा काही अटी निवडून राइट-क्लिक करा आणि “Explain with Yaani” निवडा. स्पष्टीकरण ऐका आणि मूळ ओळ तपासा.")}</p>
          <p>{tr("A self-check appears for two distinct supported terms in English, Hindi or Marathi. It cannot unlock another website’s Agree button.",
            "दो अलग और उपयुक्त शर्तें मिलने पर अंग्रेज़ी, हिन्दी या मराठी में जाँच दिखती है। इससे किसी और साइट का सहमति बटन नहीं खुलता।",
            "दोन वेगळ्या आणि योग्य अटी सापडल्यावर इंग्रजी, हिंदी किंवा मराठीत चाचणी दिसते. यामुळे दुसऱ्या साइटचे संमती बटण उघडत नाही.")}</p>
          <p className={styles.notice}>{tr("When you ask, text goes to Yaani and Sarvam. Avoid pages with private information.",
            "आपके कहने पर टेक्स्ट Yaani और Sarvam को जाता है। निजी जानकारी वाले पेज पर इसका इस्तेमाल न करें।",
            "तुम्ही सांगितल्यावर मजकूर Yaani आणि Sarvam कडे जातो. खाजगी माहिती असलेल्या पानांवर हे वापरू नका.")}</p>
          <div className="links">
            <a href="/yaani-extension.zip" download>{t.download} (ZIP)</a>
            <a href="/sample">{t.sample} →</a>
            <a href="/read">{tr("Photo or PDF? Use the reader", "फ़ोटो या PDF यहाँ खोलें", "फोटो किंवा PDF इथे उघडा")} →</a>
          </div>
          <h3>{tr("Install on desktop Chrome", "कंप्यूटर पर Chrome में इंस्टॉल करें", "संगणकावर Chrome मध्ये इंस्टॉल करा")}</h3>
          <ol>{t.steps.map(step => <li key={step}>{step}</li>)}</ol>
        </section>
        <a className="button" href="/demo/loan">{t.fullLoan} →</a>
      </main>
    </div>
  );
}
