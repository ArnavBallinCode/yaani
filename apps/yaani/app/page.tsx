import { Suspense } from "react";
import { guideText } from "@/lib/guide";
import { PAGE, type Topic } from "@/lib/help-topics";
import { helpTextMore } from "@/lib/help-text-more";
import { homeText } from "@/lib/home-text";
import { homeTextMore } from "@/lib/home-text-more";
import { AFTER, BEFORE, menuText, type ToolName } from "@/lib/menu-text";
import { siteLang } from "@/lib/site-lang";
import { moreText } from "@/lib/summary-text-more";
import { dirOf, htmlLang, isMore, READ_LANGS } from "@/lib/summary-view";
import { AskTab } from "./ask-tab";
import { Counted } from "./counted";
import { LangPick } from "./langs";
import { LiveWidget } from "./live-widget";
import { Menu } from "./menu";
import { OpeningCheck } from "./opening";
import { Welcome } from "./welcome";

const SNIPPET = `<script src="https://yaani.angarkar.tech/v1.js" async defer></script>

<form action="/apply" method="post">
  <div class="yaani" data-sitekey="YOUR_SITE_KEY"></div>
  <button type="submit" disabled>Agree</button>
</form>`;

const SUMMARY_SNIPPET = `<script src="https://yaani.angarkar.tech/summary.js" async></script>`;

const DEMOS = [["loan", "Udaan Sample Finance"], ["gym", "Dumroo Sample Fitness"], ["agreement", "Udaan Sample Finance"]] as const;

export default async function Home() {
  // Everything down to the tools comes in every language. What follows comes in three, and is English for the others.
  const { lang: below, picked } = await siteLang();
  const lang = picked ?? "en";
  const more = isMore(lang) ? lang : null;
  const t = homeText[below];
  const first = more ? homeTextMore[more] : t;
  const guide = guideText[below];
  const links = {
    en: { demo: "Try the full example", study: "Join the loan study", results: "Check our results" },
    hi: { demo: "पूरा उदाहरण आज़माएँ", study: "लोन अध्ययन में भाग लें", results: "हमारे नतीजे देखें (अंग्रेज़ी)" },
    mr: { demo: "पूर्ण उदाहरण पाहा", study: "कर्जाच्या अभ्यासात सहभागी व्हा", results: "आमचे निकाल पाहा (इंग्रजी)" },
  }[below];
  const menu = menuText[lang];
  const about = (name: ToolName) => {
    const topic = more && (Object.keys(PAGE) as Topic[]).find((key) => PAGE[key] === `/${name}`);
    return menu.tools[name][1] ?? (more && topic ? helpTextMore[more].topics[topic][1] : null);
  };
  const tools = (names: readonly ToolName[]) => (
    <ul>{names.map((name) => <li key={name}><a href={`/${name}`}>{menu.tools[name][0]}</a><p>{about(name)}</p></li>)}</ul>
  );
  const toolList = (
    <section className="site block" id="tools">
      <h2>{first.toolsTitle}</h2>
      <div className="moments">
        <div><h3>{menu.before}</h3>{tools(BEFORE)}</div>
        <div><h3>{menu.after}</h3>{tools(AFTER)}</div>
      </div>
      {more && <p className="rest">{homeTextMore[more].rest.replace("{read}", menu.tools.read[0])}</p>}
    </section>
  );
  return (
    <div lang={htmlLang(lang)} dir={dirOf(lang)}>
      <Welcome lang={lang} isChosen={picked !== null} place="home" />
      <div className="site">
        <header className="nav" dir="ltr">
          <AskTab lang={lang} langs={READ_LANGS} />
          <a className="wordmark" href="/"><mark>yaani</mark></a>
          <LangPick lang={lang} label={more ? moreText[more].language : t.language} />
          <Menu lang={lang} />
        </header>
        <section className="hero">
          <div className="intro">
            <h1>{first.title}</h1>
            <p className="lead">{first.lead}</p>
          </div>
          <OpeningCheck lang={lang} />
          <div className="actions">
            {more ? <a className="button" href="/read">{menu.tools.read[0]}</a> : <a className="button" href="/demo/loan">{t.voice}</a>}
            {!more && (lang === "en" ? <a className="button second" href="#film">{t.watch}</a> : <a className="button second" href="#guide">{guide.watch}</a>)}
          </div>
        </section>
      </div>

      {more && toolList}
      <div lang={below} dir="ltr">
        <section className="band" id="try">
          <div className="site try">
            <div>
              <h2>{t.yesTitle}</h2>
              <p className="sub">{t.yesSub}</p>
              <div className="talk">{t.answers.map(([said, then]) => <div key={said}><q>{said}</q><p>{then}</p></div>)}</div>
              <Suspense fallback={null}><Counted lang={below} /></Suspense>
            </div>
            <LiveWidget title={t.widget} lang={below} />
          </div>
        </section>

        <section className="site film guide" id="guide" aria-labelledby="guide-title">
          <div>
            <h2 id="guide-title">{guide.title}</h2>
            <p className="sub">{guide.sub}</p>
            <a className="button second" href="/demo">{links.demo} →</a>
            <details>
              <summary>{guide.read}</summary>
              {guide.lines.map((line) => <p key={line}>{line}</p>)}
              <p>{guide.voices}</p>
            </details>
          </div>
          <video key={below} aria-labelledby="guide-title" controls playsInline preload="none" width="864" height="1080" poster={`/guide-${below}.jpg`} src={`/guide-${below}.mp4`}>
            <track kind="captions" src={`/guide/${below}`} srcLang={below} label={guide.captions} />
          </video>
        </section>

        <section className="site film" id="film" aria-labelledby="film-title">
          <h2 id="film-title">{t.filmTitle}</h2>
          <p className="sub">{t.filmSub}</p>
          <video aria-labelledby="film-title" controls playsInline preload="none" width="1920" height="1080" poster="/yaani-film.jpg" src="/yaani-film.mp4" />
          <details>
            <summary>{t.transcript}</summary>
            {t.film.map((line) => <p key={line}>{line}</p>)}
          </details>
        </section>

        {!more && toolList}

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
            <ul className="pages">{DEMOS.map(([name, company]) => <li key={name}><a href={`/demo/${name}`}><strong>{company}</strong>{t.demos[name]}</a></li>)}</ul>
          </div>
        </section>

        <footer className="site foot">
          <p>{t.foot[0]}</p>
          <p>{t.foot[1]} <a href="/privacy">{t.privacy}</a></p>
          <p className="foot-links"><a href="/benchmarks">{links.results}</a> <a href="/impact">{links.study}</a></p>
          <p className="foot-links"><a href="/docs">{menuText[below].docs}</a> <a href="/portal">{menuText[below].portal}</a></p>
        </footer>
      </div>
    </div>
  );
}
