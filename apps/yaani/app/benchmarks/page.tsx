import { readFileSync } from "node:fs";
import { loanFixture } from "@yaani/core/server";
import { benchmarks } from "@/lib/benchmarks";
import { SUMMARY_LANGS } from "@/lib/summary-view";
import { AskTab } from "../ask-tab";
import { Menu } from "../menu";
import { FieldTest } from "./field";
import { Challenge } from "./challenge";
import { FirstDecisions } from "./first-decisions";
import { firstDecisions } from "@/lib/public-evidence";
import audio from "./voice.json";
import replay from "./replay.json";
import current from "./current.json";
import { ReadAcrossLanguages, ScanResults } from "./scan";
import "../docs/docs.css";
import "./results.css";

export const metadata = {
  title: "Can a guess get through? | Yaani benchmarks",
  description: "Try a loan question and see which answers Yaani accepts, misses or asks about again.",
};

const n = (value: number) => value.toLocaleString("en-IN");
type Row = ReturnType<typeof benchmarks>["all"];

function Counts({ rows, label }: { rows: Row[]; label: string }) {
  return (
    <table aria-label={label}>
      <thead><tr><th scope="col">{label}</th><th scope="col">False passes</th><th scope="col">Right on first try</th></tr></thead>
      <tbody>{rows.map(row => (
        <tr key={row.name}>
          <th scope="row">{row.name}</th>
          <td>{n(row.unsafe)} of {n(row.negative)}</td>
          <td>{n(row.passed)} of {n(row.positive)}</td>
        </tr>
      ))}</tbody>
    </table>
  );
}

export default function Benchmarks() {
  const { all, languages, trials } = benchmarks(readFileSync("../../docs/EVIDENCE.md", "utf8"));
  const latest = trials.at(-2)!;
  return (
    <div className="site devdocs benchmarks">
      <header className="nav">
        <AskTab lang="en" langs={SUMMARY_LANGS} />
        <a className="wordmark" href="/"><mark>yaani</mark></a>
        <Menu lang="en" />
      </header>
      <main>
        <h1>Can a guess get through?</h1>
        <p>One guess got through in an early test. Today, Yaani accepts <strong>{n(all.unsafe)} of {n(all.negative)}</strong> wrong or unproven replies in our repeat tests. Try the original guess below.</p>
        <p><a href="#comparison">Compare Yaani with two standalone Sarvam models →</a></p>
        <p><a href="/listen">Hear two replies and decide which should pass →</a></p>
        <p><a href="/film/community">Hear four loan questions and read what people found difficult →</a></p>
        <p><a href="#field">Try the fix inspired by a first-time user →</a></p>
        <section id="challenge">
          <h2>Try to fool Yaani</h2>
          <figure>
            <figcaption className="fine">Udaan Sample Finance · Fictional loan · Late payment</figcaption>
            <blockquote><mark>{loanFixture.facts.lateCharge.quotes[0].text}</mark></blockquote>
          </figure>
          <Challenge missedGuess={firstDecisions.missedGuess} question={loanFixture.scripts["loan.check2"].text.en} />
          <p>Need help with a real charge? Ask your lender to show you each missed date and its fee.</p>
        </section>
        <FirstDecisions />
        <FieldTest />
        <section>
          <h2>What we check before release</h2>
          <p>We rerun {n(all.negative + all.positive)} labelled answers. A false pass means a wrong answer or a guess got through. The last column shows how many correct answers passed immediately.</p>
          <Counts rows={languages} label="Language" />
          <p>We used these answers to improve Yaani. The test tells us when an old mistake returns.</p>
        </section>
        <section id="wording">
          <h2>When does Yaani ask again?</h2>
          <p>A borrower may explain the fee in Hindi and name the amount in English. We tested 413 more AI-written replies before and after changing how Yaani reads mixed languages, deductions and totals. Two models supplied the labels.</p>
          <Counts rows={[{ name: "First run", positive: 250, passed: 106, negative: 163, unsafe: 0 }, current.wording]} label="Typed replies" />
          <p><strong>{current.wording.positive - current.wording.passed} replies labelled correct needed another try.</strong> We replayed each twice. The exact amount advanced every time. A wrong amount never did. A script supplied those follow-ups, so this cannot tell us how many people would finish.</p>
          <details>
            <summary>Compare languages and see why some replies stayed locked</summary>
            <Counts rows={current.wordingLanguages} label="After changes" />
            <p>Two Hindi replies labelled correct gave a different bank deposit from the fictional agreement. We kept them in the count. A correct late fee cannot erase a conflicting deposit.</p>
            <figure>
              <figcaption className="fine">Udaan Sample Finance · Fictional loan · Processing fee</figcaption>
              <blockquote>{loanFixture.facts.received.quotes[0].text}</blockquote>
            </figure>
            <p>We ran offline sessions and supplied favourable model scores. For every completed session, we checked the receipt and tried to use the confirmation twice. The second use always failed.</p>
            <a href="https://github.com/ArnavBallinCode/yaani/blob/main/docs/LOAN-AUDIO.md#larger-wording-test">Check the labels and replay method →</a>
          </details>
        </section>
        <section>
          <h2>Can I say it my way?</h2>
          <p>“I still owe two instalments” and “I also owe a late fee” describe different costs. We held back a set of AI-written replies in English, Hindi and Marathi to see how Yaani handled unfamiliar wording.</p>
          <Counts rows={[...replay.typed, current.retest]} label="Typed answers" />
          <p>The first run missed 16 correct replies. We fixed how Yaani reads the shortfall, separates instalments from penalties and checks the arithmetic. The last row repeats the third row after those fixes.</p>
          <p>Across all three sets, the current rules accepted <strong>{current.combined.passed} of {current.combined.positive}</strong> correct replies. Four still prompted clarification. All {current.combined.negative} wrong or uncertain replies stayed locked. These are familiar typed examples, tested offline.</p>
          <details>
            <summary>What if the model is too confident?</summary>
            <p>We repeated {current.rechecked} negative cases and made {n(current.variations)} variations by adding doubt, corrections or conditions to correct replies. When the check consulted the model, our test supplied favourable labels. None passed.</p>
            <p>We also varied the fee, count and total across nine fictional agreements. All 54 consistent calculations passed. All 1,242 conflicting ones stayed locked.</p>
            <a href="https://github.com/ArnavBallinCode/yaani/blob/main/docs/LOAN-AUDIO.md">See the inputs, rules and limits →</a>
          </details>
          <h2>Did the same recordings work better?</h2>
          <p>Eight computer voices read the original replies. We replayed the same audio after changing the rules. Each pair of rows compares identical files.</p>
          <Counts rows={replay.voice} label="Spoken answers" />
          <p>We ran the first 153 recordings locally with live speech recognition. When credit ran out, we finished the other 23 on a later deployment. Together the two revisions accepted 61 of 70 correct answers and none of the other 106. These were familiar synthetic examples. We still need uncoached speakers on real phones.</p>
          <details>
            <summary>Original results, noise and mistakes</summary>
            <Counts rows={audio.rows} label="Original test" />
            <p>The original test kept all 176 replies. The 90 recordings we tested with added noise got the same pass decisions as their clean versions. When asked for just the amount in a separate scripted test, {audio.short.passed} of {audio.short.positive} correct spoken amounts passed and {audio.short.unsafe} of {audio.short.negative} wrong ones did.</p>
            <p>All {audio.controls.total} original silence and noise tests stayed locked. Yaani counted {audio.controls.wrong} as wrong, which could cost someone an attempt. We retried {audio.busy} audio requests that initially hit rate limits.</p>
            <p>A separate diagnostic accepted a rounded deposit of ₹76,000. The loan credits ₹76,400. Yaani now asks how much the borrower will be short before the agreement can go ahead.</p>
          </details>
          <a href="https://github.com/ArnavBallinCode/yaani/blob/main/docs/LOAN-AUDIO.md">See the results by language and question →</a>
        </section>
        <ScanResults />
        <ReadAcrossLanguages />
        <section>
          <h2>What surprised us</h2>
          <p>A Sarvam agent wrote fresh answers in each round. In {latest.name.toLowerCase()}, Yaani asked again for {latest.again} of {latest.positive} answers the agent intended to be right and marked {latest.wrong} wrong. The agent sometimes left out part of the answer.</p>
          <Counts rows={trials} label="First run" />
          <p>These are the results before we learned from each set. “Said aloud” used computer voices and Saaras transcription. The last column counts answers intended to be right.</p>
          <p>These tests can’t tell us how people do on their own phones. The AI labels still need independent review.</p>
          <a href="https://github.com/ArnavBallinCode/yaani/blob/main/docs/EVIDENCE.md">See the exact examples and failures →</a>
          <details>
            <summary>Reproduce these results</summary>
            <p>From the repository root, run <code>npm ci</code> on Node 24, then <code>npm test</code>. The tests compare the saved results with the published report. No API key is needed.</p>
          </details>
          <a className="button" href="/demo/loan">Try the full loan check</a>
        </section>
      </main>
    </div>
  );
}
