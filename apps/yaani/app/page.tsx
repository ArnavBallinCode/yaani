import { Suspense } from "react";
import { description, origin, repo } from "@/lib/discovery";
import { guideText } from "@/lib/guide";
import { homeText } from "@/lib/home-text";
import { homeTextMore, tryCheckText } from "@/lib/home-text-more";
import { isMoreCheck } from "@/lib/lines";
import { AFTER, BEFORE, menuText, type ToolName } from "@/lib/menu-text";
import { agreements } from "@/lib/agreement-examples";
import { AgreementArt } from "./agreement-art";
import { readText } from "@/lib/read-text";
import { siteLang } from "@/lib/site-lang";
import { moreText } from "@/lib/summary-text-more";
import { dirOf, hasVoice, htmlLang, isMore, READ_LANGS } from "@/lib/summary-view";
import { AskTab } from "./ask-tab";
import { Counted } from "./counted";
import { CommunityReviews } from "./community-reviews";
import { films } from "./film/catalog";
import { InlineFilm } from "./film/inline-film";
import { LangPick } from "./langs";
import { LiveWidget } from "./live-widget";
import { Menu } from "./menu";
import { OpeningCheck } from "./opening";
import { proofText } from "./sarvam/copy";
import { Welcome } from "./welcome";
import styles from "./home.module.css";

const SNIPPET = `<script src="https://yaani.angarkar.tech/v1.js" async defer></script>

<form action="/apply" method="post">
  <div class="yaani" data-sitekey="YOUR_SITE_KEY"></div>
  <button type="submit" disabled>Agree</button>
</form>`;

const SUMMARY_SNIPPET = `<script src="https://yaani.angarkar.tech/summary.js" async></script>`;

const DEMOS = [["loan", "Udaan Sample Finance"], ["gym", "Dumroo Sample Fitness"], ["agreement", "Udaan Sample Finance"]] as const;

function Arrow() {
  return <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 10h14m-6-6 6 6-6 6" /></svg>;
}

const title = "Yaani | Find hidden costs in agreements";
export const metadata = {
  title, description,
  alternates: { canonical: "/", types: { "application/json": "/evidence.json", "text/plain": "/llms.txt" } },
  openGraph: { title, description, type: "website", siteName: "Yaani", url: "/", images: ["/yaani-story.png"] },
  twitter: { card: "summary_large_image", title, description, images: ["/yaani-story.png"] },
};

const application = {
  "@context": "https://schema.org", "@type": "WebApplication",
  name: "Yaani", url: origin, description, applicationCategory: "FinanceApplication",
  operatingSystem: "Web", image: origin + "/yaani-story.png",
  inLanguage: READ_LANGS.map(htmlLang),
  subjectOf: [origin + "/film", origin + "/benchmarks", repo],
};

function Headline({ title, emphasis }: { title: string; emphasis?: string }) {
  const [before, after] = emphasis ? title.split(emphasis) : [title];
  return (
    <h1 tabIndex={-1}>
      {before}{after !== undefined && <><span>{emphasis}
        <svg aria-hidden="true" viewBox="0 0 240 16" preserveAspectRatio="none" fill="currentColor">
          <path d="M2 10Q92 -5 228 5Q246 7 236 10Q117 4 4 14Q-2 14 2 10M95 14Q150 7 202 12Q207 14 194 14Q160 11 95 16Z" />
        </svg>
      </span>{after}</>}
    </h1>
  );
}

export default async function Home() {
  const { lang: below, picked } = await siteLang();
  const lang = picked ?? "en";
  const more = isMore(lang) ? lang : null;
  const tryCheck = isMoreCheck(lang) ? tryCheckText[lang] : null;
  const t = homeText[below];
  /** Where the first screen leads, in the reader's language. */
  const next = more && !tryCheck
    ? { href: "/read?sample=1", label: readText[more].go }
    : { href: "/demo/loan", label: tryCheck ?? t.voice };
  const first = more ? homeTextMore[more] : t;
  const guide = guideText[below];
  const menu = menuText[lang];
  const tools = (names: readonly ToolName[], reminder = false) => (
    <ul>
      {names.map(name => <li key={name}>
        <a href={`/${name}`}>{menu.tools[name][0]} <Arrow /></a>
        {menu.tools[name][1] && <p>{menu.tools[name][1]}</p>}
      </li>)}
      {reminder && <li>
        <a href="/demo/reminder">{t.reminder} <Arrow /></a>
        <p>{t.reminderSub}</p>
      </li>}
    </ul>
  );
  const paths = (
    <div className={`site ${styles.paths}`} lang={below} dir="ltr">
      <section>
        <h2>{t.outcome}</h2>
        <p>{t.outcomeSub}</p>
        <a href="/offers?sample=1">{t.compare} <Arrow /></a>
      </section>
      <section id="sarvam">
        <h2>{t.sarvam}</h2>
        <p>{t.sarvamSub}</p>
        <a href="#try">{t.voice} <Arrow /></a>
        <a href="/sarvam">{proofText[below].link} <Arrow /></a>
      </section>
      <section id="evidence">
        <h2>{t.evidence}</h2>
        <p>{t.evidenceSub}</p>
        <a href="/listen">{t.listen} <Arrow /></a>
        <a href={films.field.href}>{t.story.field} ({films.field.duration}) <Arrow /></a>
        <a href="/benchmarks">{t.results} <Arrow /></a>
      </section>
    </div>
  );
  return (
    <div className={styles.home} lang={htmlLang(lang)} dir={dirOf(lang)}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(application).replace(/</g, "\\u003c") }} />
      <header className="site nav" dir="ltr">
        <a className="wordmark" href="/"><mark>yaani</mark></a>
        {!more && <nav className={styles.shortcuts}>
          <a href="#examples">{t.examplesNav}</a>
          <a href="#guide">{t.how}</a>
          <a href="#tools">{t.tools}</a>
          <a href="/benchmarks">{t.evidence}</a>
        </nav>}
        <AskTab lang={lang} langs={READ_LANGS} />
        <LangPick lang={lang} label={more ? moreText[more].language : t.language} />
        <Menu lang={lang} />
      </header>
      <main>
        <div className="site">
          <section className={`hero ${styles.hero}`}>
            {!more && <p className={styles.languageCount}>
              <svg aria-hidden="true" viewBox="0 0 30 24" width="30" height="24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
                <path d="M3 10v4m5-9v14M13 2v20M18 7v10m5-13v16m5-10v4" />
              </svg>
              {t.languages.replace("{read}", String(READ_LANGS.length)).replace("{spoken}", String(READ_LANGS.filter(hasVoice).length))}
            </p>}
            <div className={styles.headline}>
              {!more && <p className={styles.kinds}>{{
                en: "Loans · Rent · Insurance · Subscriptions",
                hi: "लोन · किराया · बीमा · सब्सक्रिप्शन",
                mr: "कर्ज · भाडे · विमा · सदस्यत्व",
              }[below]}</p>}
              <Headline title={first.title} emphasis={more ? undefined : t.emphasis} />
            </div>
            <p className="lead">{first.lead}</p>
            <div className={styles.actions}>
              <a className="button" href="/demo/agreement" lang={below} dir="ltr">
                {{ en: "Open the full loan agreement", hi: "लोन का पूरा समझौता खोलें", mr: "संपूर्ण कर्ज करार उघडा" }[below]} <Arrow />
              </a>
              <a href="/read">{more ? menu.tools.read[0] : t.check} <Arrow /></a>
              <a href={films.story.href} lang={below} dir="ltr">
                <svg width="23" height="23" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="1.6" /><path fill="currentColor" d="M10 7.5v9l7-4.5z" /></svg>
                {t.watch} <span>({films.story.duration})</span>
              </a>
              <a className={styles.extension} href="/extension" lang={below} dir="ltr">
                <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="4" width="20" height="16" rx="3" /><path d="M15 4v16M2 9h13" /></svg>
                {t.extension} <Arrow />
              </a>
            </div>
            <Welcome lang={lang} isChosen={picked !== null} place="home" />
            <div className={styles.sheet}>
              <div className={styles.caption}>
                <strong>{more ? first.opening.clause : t.sampleLoan}</strong>
                {more ? <a href={next.href}>{next.label} <Arrow /></a> : <a href="/demo">{t.demo} <Arrow /></a>}
              </div>
              <OpeningCheck lang={lang} next={next} invite={more ? undefined : t.invite} />
            </div>
          </section>
        </div>

        <section className={`site ${styles.examples}`} id="examples" lang={below} dir="ltr">
          <div className={styles.sectionHead}>
            <h2>{t.examplesTitle}</h2>
            <p>{t.examplesHint}</p>
          </div>
          <ul>{agreements.map(({ id, name, question, href }) => (
            <li key={id}>
              <a href={href}>
                <AgreementArt kind={id} />
                <strong>{name[below]} <Arrow /></strong>
                <span>{question[below]}</span>
              </a>
            </li>
          ))}</ul>
        </section>
        <div className="site" lang={below} dir="ltr">
          <CommunityReviews lang={below} />
          <a className={styles.community} href={films.community.href}>
            <img src="/community-preview.jpg" alt="" width="96" height="96" loading="lazy" />
            <div>
              <strong>{{
                en: "Two people, four loan questions",
                hi: "दो लोगों ने लोन के बारे में चार सवाल पूछे",
                mr: "दोघांनी कर्जाबद्दल चार प्रश्न विचारले",
              }[below]}</strong>
              <span>{{
                en: "Watch the recording and read community feedback",
                hi: "रिकॉर्डिंग देखिए और लोगों की राय पढ़िए",
                mr: "रेकॉर्डिंग पाहा आणि लोकांच्या प्रतिक्रिया वाचा",
              }[below]} · {films.community.duration}</span>
            </div>
            <Arrow />
          </a>
        </div>
        <section className={`site block ${styles.tools}`} id="tools">
          <h2>{first.toolsTitle}</h2>
          <div className="moments">
            <div><h3>{menu.before}</h3>{tools(BEFORE)}</div>
            <div><h3>{menu.after}</h3>{tools(AFTER, !more)}</div>
          </div>
          {more && <p className="rest">{homeTextMore[more].rest.replace("{read}", menu.tools.read[0]).replace("{check}", tryCheck ?? "")}</p>}
        </section>

        <div lang={below} dir="ltr">
          <section className="band" id="try">
            <div className="site try">
              <div>
                <h2>{t.yesTitle}</h2>
                <p className="sub">{t.yesSub}</p>
                <a className={styles.read} href="/demo/loan">{t.fullLoan} <Arrow /></a>
                <details>
                  <summary>{t.examples}</summary>
                  <div className="talk">{t.answers.map(([said, then]) => <div key={said}><q>{said}</q><p>{then}</p></div>)}</div>
                </details>
                <Suspense fallback={null}><Counted lang={below} /></Suspense>
              </div>
              <LiveWidget title={t.widget} lang={below} />
            </div>
          </section>

          {paths}
          <div className={`site ${styles.movies}`}>
            <section className="film" id="guide" aria-labelledby="guide-title">
              <h2 id="guide-title">{guide.title}</h2>
              <p className="sub">{guide.sub}</p>
              <video key={below} aria-labelledby="guide-title" controls playsInline preload="none" width="864" height="1080" poster={`/guide-${below}.jpg`} src={`/guide-${below}.mp4`}>
                <track kind="captions" src={`/guide/${below}`} srcLang={below} label={guide.captions} />
              </video>
              <details>
                <summary>{guide.read}</summary>
                {guide.lines.map((line) => <p key={line}>{line}</p>)}
                <p>{guide.voices}</p>
              </details>
            </section>
            <section className="film" id="film" aria-labelledby="film-title">
              <h2 id="film-title">{t.story.title}</h2>
              <p className="sub">{t.story.about}</p>
              <InlineFilm key={below} id="story" lang={below} label={t.watch} transcript={t.transcript} />
              <div className={styles.moreFilms}>
                <a href={films.story.href + "#transcripts"}>{t.story.chapters}</a>
                <a href={films.short.href}>{t.story.short} ({films.short.duration})</a>
              </div>
              <details>
                <summary>{t.filmTitle} (1:22)</summary>
                <p>{t.filmSub} <a href="/yaani-film.mp4">{t.watch}</a></p>
                <p><strong>{t.transcript}</strong></p>
                {t.film.map((line) => <p key={line}>{line}</p>)}
              </details>
              <a className={styles.read} href="/demo">{t.demo} <Arrow /></a>
            </section>
          </div>

          <section className="band" id="add">
            <div className="site">
              <h2>{t.addTitle}</h2>
              <div className="ways">
                <div>
                  <h3>{t.lock}</h3>
                  <p>{t.lockSub} <a href="/docs#check">{t.guide}</a></p>
                  <pre className="snippet" tabIndex={0}><code>{SNIPPET}</code></pre>
                  <div className="actions"><a className="button" href="/portal">{t.openPortal}</a></div>
                </div>
                <div>
                  <h3>{t.explain}</h3>
                  <p>{t.explainSub} <a href="/sample">{t.sample}</a></p>
                  <pre className="snippet" tabIndex={0}><code>{SUMMARY_SNIPPET}</code></pre>
                  <a className={styles.read} href="/extension">{t.extension} <Arrow /></a>
                </div>
              </div>
              <h3 className={styles.fictional}>{t.fictional}</h3>
              <ul className="pages">{DEMOS.map(([name, company]) => <li key={name}><a href={`/demo/${name}`}><strong lang="en">{company}</strong>{t.demos[name]}</a></li>)}</ul>
            </div>
          </section>
        </div>
      </main>

      <footer className="site foot" lang={below} dir="ltr">
        <p>{t.foot[0]}</p>
        <p>{t.foot[1]} <a href="/privacy">{t.privacy}</a></p>
        <p className="foot-links"><a href="/benchmarks">{t.results}</a> <a href="/impact">{t.study}</a> <a href="/docs">{menuText[below].docs}</a> <a href="/portal">{menuText[below].portal}</a></p>
      </footer>
    </div>
  );
}
