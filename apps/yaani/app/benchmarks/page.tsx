import { readFileSync } from "node:fs";
import { loanFixture } from "@yaani/core/server";
import { benchmarks } from "@/lib/benchmarks";
import { SUMMARY_LANGS } from "@/lib/summary-view";
import { AskTab } from "../ask-tab";
import { Menu } from "../menu";
import { Challenge } from "./challenge";
import audio from "./voice.json";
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
        <p>Of {n(all.negative)} wrong or unproven answers we tested, Yaani accepted <strong>{n(all.unsafe)}</strong>. What happens if you try your own?</p>
        <section>
          <h2>Try to fool Yaani</h2>
          <figure>
            <figcaption className="fine">Udaan Sample Finance · Fictional loan · Late payment</figcaption>
            <blockquote><mark>{loanFixture.facts.lateCharge.quotes[0].text}</mark></blockquote>
          </figure>
          <Challenge question={loanFixture.scripts["loan.check2"].text.en} />
          <p>Need help with a real charge? Ask your lender to show you each missed date and its fee.</p>
        </section>
        <section>
          <h2>What we check before release</h2>
          <p>We rerun {n(all.negative + all.positive)} labelled answers. A false pass means a wrong answer or a guess got through. The last column shows how many correct answers passed immediately.</p>
          <Counts rows={languages} label="Language" />
          <p>We used these answers to improve Yaani. The test tells us when an old mistake returns.</p>
        </section>
        <section>
          <h2>What happens with unfamiliar wording?</h2>
          <p>We tried 176 new loan replies in English, Hindi and Marathi. AI writers and separate AI reviewers labelled them before testing. We kept every reply, including the ones Yaani struggled to understand.</p>
          <Counts rows={audio.rows} label="Loan replies" />
          <p>Eight computer voices read the replies. We added noise to 90 of the recordings. Those same 90 got identical pass decisions with and without noise.</p>
          <p>Yaani asked again for 56 of 70 correct replies in clean audio. Most also failed when typed. In a separate test after Yaani asked for just the amount, it accepted {audio.short.passed} of {audio.short.positive} correct spoken amounts and {audio.short.unsafe} of {audio.short.negative} wrong ones.</p>
          <details>
            <summary>See errors and limits</summary>
            <p>All {audio.controls.total} silence and noise tests stayed locked. Yaani counted {audio.controls.wrong} as wrong, which could cost someone an attempt. We retried {audio.busy} audio requests that initially hit rate limits. The table uses the first completed decision for each reply.</p>
            <p>These are individual answers to fictional loan questions. We still need people to test the full conversation on their phones.</p>
          </details>
          <a href="https://github.com/ArnavBallinCode/yaani/blob/main/docs/LOAN-AUDIO.md">See the results by language and question →</a>
        </section>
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
