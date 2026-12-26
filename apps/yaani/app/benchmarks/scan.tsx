import { htmlLang, READ_LANGS } from "@/lib/summary-view";
import scan from "../../../../tests/reader/scan.json";

const names = new Intl.DisplayNames(["en"], { type: "language" });
const count = scan.languages.reduce((sum, row) => sum + row.accepted, 0);
const audio = scan.languages.filter(row => row.audio === "returned").length;

export function ScanResults() {
  return (
    <section id="scan">
      <h2>What survived the scan?</h2>
      <p>We sent a picture of the fictional loan through Document AI on 27 December. All {scan.matched} clauses appeared in the extracted words, ignoring case, punctuation and spaces. Each of the {scan.quotes} quotes Yaani selected matched those words exactly.</p>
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
      <a href="/read?sample=scan">Try the same scan →</a>
    </section>
  );
}
