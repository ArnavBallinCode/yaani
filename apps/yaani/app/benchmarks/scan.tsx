import { publicDocs } from "@yaani/core";
import { hasVoice, htmlLang, READ_LANGS, type ReadLang } from "@/lib/summary-view";
import scan from "../../../../tests/reader/scan.json";
import { Reading } from "./reading";
import example from "./reading.json";
import latest from "../../../../tests/reader/recheck.json";
import languages from "../../../../tests/reader/language-test.json";

const names = new Intl.DisplayNames(["en"], { type: "language" });
const count = scan.languages.reduce((sum, row) => sum + row.accepted, 0);
const audio = scan.languages.filter(row => row.audio === "returned").length;

export function ScanResults() {
  return (
    <section id="scan">
      <h2>What survived the scan?</h2>
      <p>In the first full run on 27 December, Document AI read a picture of the fictional loan. All {scan.matched} clauses appeared in the extracted words, ignoring case, punctuation and spaces. Each of the {scan.quotes} quotes Yaani selected matched those words exactly.</p>
      <p><strong>{count} of {scan.points * scan.languages.length} explanations were available.</strong> We checked every selected point in {scan.languages.length} languages. One Hindi explanation was missing. Readers can still inspect the original clause.</p>
      <details>
        <summary>Check each language</summary>
        <table aria-label="One scan through the reader">
          <thead><tr><th scope="col">Language</th><th scope="col">Points</th><th scope="col">Audio</th></tr></thead>
          <tbody>{READ_LANGS.map(lang => {
            const row = scan.languages.find(entry => entry.lang === lang)!;
            return (
              <tr key={lang}>
                <th scope="row">{names.of(htmlLang(lang))}</th>
                <td>{row.accepted} of {scan.points}</td>
                <td>{row.audio === "returned" ? "Received" : "Text only"}</td>
              </tr>
            );
          })}</tbody>
        </table>
        <p>In this run, Sarvam Translate recovered 24 lines that Mayura produced but Yaani withheld. Both went through the same checks. We requested audio for the first available point in each of {audio} spoken languages.</p>
        <p>This measures availability on one clean image. Fluent speakers still need to assess the wording and pronunciation.</p>
        <a href="https://github.com/ArnavBallinCode/yaani/blob/main/docs/READER-CHECK.md">Inspect the method and the files →</a>
      </details>
      <a href="#languages">Compare a line from the next run ↓</a>
      <a href="/read?sample=scan">Try the same scan →</a>
    </section>
  );
}

const labels = Object.fromEntries(READ_LANGS.map(lang => [lang, names.of(htmlLang(lang))])) as Record<ReadLang, string>;
const source = publicDocs["udaan-loan-v1"].terms.split("\n")[example.clause - 1]!;
const available = latest.languages.reduce((sum, row) => sum + row.accepted, 0);

const saved = READ_LANGS.filter(lang => Object.hasOwn(example.items, lang));

export function ReadAcrossLanguages() {
  return (
    <section id="languages">
      <h2>What does it cost to repay early?</h2>
      <p>What does the 4% apply to? Compare the same line in {saved.length} languages or listen in {saved.filter(hasVoice).length}. These are saved examples. No upload or microphone needed.</p>
      <Reading source={source} names={labels} />
      <details>
        <summary>What the number check missed in Tamil</summary>
        <p>The reader picked two points on its second scan and returned {available} of {latest.points * latest.languages.length} explanations. It withheld the processing fee in Tamil. The early closure explanation kept the right percentage but called the fee interest. We removed that recording and added a check for this error.</p>
        <p>Before removing the Tamil example, we played all the original recordings back through Yaani’s voice help service, starting in a different language. It switched to the intended language for {languages.choices.filter(row => row.lang === row.selected).length} of {languages.choices.length} clips. This checks only language selection. A fluent speaker still needs to assess the words and pronunciation.</p>
        <a href="https://github.com/ArnavBallinCode/yaani/blob/main/docs/READER-CHECK.md#checking-one-clause-across-languages">Check the sample and method →</a>
      </details>
      <a href="/read?sample=scan">Run the fictional scan yourself →</a>
    </section>
  );
}
