import { Suspense } from "react";
import { guideText } from "@/lib/guide";
import { homeText } from "@/lib/home-text";
import { homeTextMore } from "@/lib/home-text-more";
import { AFTER, BEFORE, menuText, type ToolName } from "@/lib/menu-text";
import { opening } from "@/lib/opening";
import { readText } from "@/lib/read-text";
import { siteLang } from "@/lib/site-lang";
import { moreText } from "@/lib/summary-text-more";
import { dirOf, htmlLang, isMore, READ_LANGS } from "@/lib/summary-view";
import { AskTab } from "./ask-tab";
import { Counted } from "./counted";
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

function Headline({ title }: { title: string }) {
  const [before, after] = title.split("{fee}");
  return (
    <h1 tabIndex={-1}>
      {before}{after !== undefined && <mark>{opening.fee}
        <svg aria-hidden="true" viewBox="0 0 220 80" preserveAspectRatio="none">
          <path fill="var(--marker)" d="M4 18Q94 9 216 11l-4 7 5 1-3 9 3 3-6 29 2 4-3 4Q98 66 1 74l3-7-2-6 4-26-3-2z" />
          <path fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" d="M10 76Q94 65 202 71M133 74q41-3 64-1" />
        </svg>
      </mark>}{after}
    </h1>
  );
}

export default async function Home() {
  const { lang: below, picked } = await siteLang();
  const lang = picked ?? "en";
  const more = isMore(lang) ? lang : null;
  const t = homeText[below];
  const first = more ? homeTextMore[more] : t;
  const guide = guideText[below];
  const menu = menuText[lang];
  const tools = (names: readonly ToolName[]) => (
    <ul>{names.map(name => <li key={name}><a href={`/${name}`}>{menu.tools[name][0]} <Arrow /></a></li>)}</ul>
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
        <a href="/benchmarks">{t.results} <Arrow /></a>
      </section>
    </div>
  );
  return (
    <div className={styles.home} lang={htmlLang(lang)} dir={dirOf(lang)}>
      <header className="site nav" dir="ltr">
        <a className="wordmark" href="/"><mark>yaani</mark></a>
        {!more && <nav className={styles.shortcuts}>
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
          <Welcome lang={lang} isChosen={picked !== null} place="home" />
          <section className={`hero ${styles.hero}`}>
            <div>
              <Headline title={first.title} />
              <p className="lead">{first.lead}</p>
              {more && <a className={styles.read} href="/read">{menu.tools.read[0]} <Arrow /></a>}
              <div className={styles.actions} lang={below} dir="ltr">
                <a className="button" href="/demo">{t.demo} <Arrow /></a>
                <a href="/film">
                  <svg width="23" height="23" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="1.6" /><path fill="currentColor" d="M10 7.5v9l7-4.5z" /></svg>
                  {t.watch} <span>(1:54)</span>
                </a>
              </div>
            </div>
            <div className={styles.sheet}>
              <div className={styles.caption}>
                {more ? first.opening.clause : <><strong>{t.sampleLoan}</strong> <span lang="en">Udaan Sample Finance</span></>}
              </div>
              <OpeningCheck lang={lang} next={more
                ? { href: "/read?sample=1", label: readText[more].go }
                : { href: "/demo/loan", label: t.voice }} />
            </div>
          </section>
        </div>

        {!more && paths}
        <section className={`site block ${styles.tools}`} id="tools">
          <h2>{first.toolsTitle}</h2>
          <div className="moments">
            <div><h3>{menu.before}</h3>{tools(BEFORE)}</div>
            <div><h3>{menu.after}</h3>{tools(AFTER)}</div>
          </div>
          {more && <p className="rest">{homeTextMore[more].rest.replace("{read}", menu.tools.read[0])}</p>}
        </section>
        {more && paths}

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
              <h2 id="film-title">{t.filmTitle}</h2>
              <p className="sub">{t.filmSub}</p>
              <video aria-labelledby="film-title" controls playsInline preload="none" width="1920" height="1080" poster="/yaani-film.jpg" src="/yaani-film.mp4" />
              <details>
                <summary>{t.transcript}</summary>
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
                  <details>
                    <summary>{t.extension}</summary>
                    <ol>
                      <li><a href="/yaani-extension.zip" download>{t.download}</a></li>
                      {t.steps.map((step) => <li key={step}>{step}</li>)}
                    </ol>
                  </details>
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
