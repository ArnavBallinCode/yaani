import { guideText } from "@/lib/guide";
import { homeText } from "@/lib/home-text";
import { AFTER, BEFORE, menuText, type ToolName } from "@/lib/menu-text";
import { siteLang } from "@/lib/site-lang";
import { AskTab } from "./ask-tab";
import { SiteLangs } from "./langs";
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
  const { lang, isChosen } = await siteLang();
  const t = homeText[lang];
  const guide = guideText[lang];
  const menu = menuText[lang];
  const tools = (names: readonly ToolName[]) => (
    <ul>{names.map((name) => <li key={name}><a href={`/${name}`}>{menu.tools[name][0]}</a><p>{menu.tools[name][1]}</p></li>)}</ul>
  );
  return (
    <div lang={lang}>
      <Welcome lang={lang} isChosen={isChosen} place="home" />
      <div className="site">
        <header className="nav">
          <AskTab lang={lang} />
          <a className="wordmark" href="/"><mark>yaani</mark></a>
          <SiteLangs lang={lang} label={t.language} />
          <Menu lang={lang} />
        </header>
        <section className="hero">
          <div className="intro">
            <h1>{t.title}</h1>
            <p className="lead">{t.lead}</p>
          </div>
          <OpeningCheck lang={lang} />
          <div className="actions"><a className="button" href="/demo/loan">{t.voice}</a>{lang === "en" ? <a className="button second" href="#film">{t.watch}</a> : <a className="button second" href="#guide">{guide.watch}</a>}</div>
        </section>
      </div>

      <section className="band" id="try">
        <div className="site try">
          <div>
            <h2>{t.yesTitle}</h2>
            <p className="sub">{t.yesSub}</p>
            <div className="talk">{t.answers.map(([said, then]) => <div key={said}><q>{said}</q><p>{then}</p></div>)}</div>
          </div>
          <LiveWidget title={t.widget} lang={lang} />
        </div>
      </section>

      <section className="site film guide" id="guide" aria-labelledby="guide-title">
        <div>
          <h2 id="guide-title">{guide.title}</h2>
          <p className="sub">{guide.sub}</p>
          <details>
            <summary>{guide.read}</summary>
            {guide.lines.map((line) => <p key={line}>{line}</p>)}
            <p>{guide.voices}</p>
          </details>
        </div>
        <video key={lang} aria-labelledby="guide-title" controls playsInline preload="none" width="864" height="1080" poster={`/guide-${lang}.jpg`} src={`/guide-${lang}.mp4`}>
          <track kind="captions" src={`/guide/${lang}`} srcLang={lang} label={guide.captions} />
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

      <section className="site block" id="tools">
        <h2>{t.toolsTitle}</h2>
        <div className="moments">
          <div><h3>{menu.before}</h3>{tools(BEFORE)}</div>
          <div><h3>{menu.after}</h3>{tools(AFTER)}</div>
        </div>
      </section>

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
        <p className="foot-links"><a href="/docs">{menu.docs}</a> <a href="/portal">{menu.portal}</a></p>
      </footer>
    </div>
  );
}
