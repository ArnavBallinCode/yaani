import type { Metadata } from "next";
import { SUMMARY_LANGS } from "@/lib/summary-view";
import { AskTab } from "../ask-tab";
import { Snippet, SummaryExample } from "./examples";
import { formSnippet, verifySnippet } from "@/lib/snippets";
import "./docs.css";
import { Menu } from "../menu";

export const metadata: Metadata = {
  title: "Developer docs | Yaani",
  description: "Add a spoken summary to a page or check understanding before a form is submitted.",
};

export default function Docs() {
  return (
    <div className="site devdocs">
      <header className="nav">
        <AskTab lang="en" langs={SUMMARY_LANGS} />
        <a className="wordmark" href="/"><mark>yaani</mark></a>
        <nav><a href="#summary">Summary</a><a href="#check">Form check</a></nav>
        <Menu lang="en" />
      </header>
      <main>
        <h1>Add Yaani to your site</h1>
        <p>Visitors choose English, Hindi or Marathi. Pick the tool you need.</p>

        <section id="summary">
          <h2>Explain a page</h2>
          <p>Paste this before <code>&lt;/body&gt;</code>. No key needed. Visitors can use a floating button to explain the page or select a passage to hear just that part.</p>
          <SummaryExample />
          <p className="hint">Page text goes to Yaani and Sarvam on request. Use public content. <a href="/privacy">Privacy</a></p>
          <a href="/sample">Try the summary →</a>
        </section>

        <section id="check">
          <h2>Check before signing</h2>
          <p>Visitors answer questions by voice or typing. Only a passed check can unlock the form. A summary alone can’t unlock it.</p>
          <p>Add your terms in the <a href="/portal">portal</a>, approve the questions Yaani writes and publish. You get a site key and a secret.</p>
          <Snippet code={formSnippet("YOUR_SITE_KEY")} label="Form HTML" />
          <details>
            <summary>Required server setup</summary>
            <p>The portal gives you <code>YAANI_SECRET</code>, <code>DOC_ID</code> and <code>DOC_HASH</code>. Keep the secret on your server. The hash changes when you publish new terms, so update both values then.</p>
            <Snippet code={verifySnippet} label="Node.js verification" />
            <p>Accept only if <code>await verified(formData)</code> returns true. Tokens work once and expire after five minutes. If verification fails, keep the form locked and offer a fresh check.</p>
          </details>
          <details>
            <summary>Let the pen point at your terms</summary>
            <p>Add <code>data-yaani-terms</code> to the element that holds the same terms you uploaded. Yaani scrolls to each line and marks the words while it speaks. Add <code>data-yaani-scroll</code> as well if that element scrolls on its own.</p>
          </details>
          <details>
            <summary>Keep the final signature separate</summary>
            <p>By default, Yaani submits the form after the visitor passes and chooses Agree. Add this listener after the form to wait for a separate click instead. The same server check still applies.</p>
            <Snippet label="JavaScript" code={'document.querySelector(".yaani").addEventListener("yaani:agree", event => {\n  event.preventDefault();\n});'} />
          </details>
          <a href="/demo/agreement">Try the signing demo →</a>
        </section>
      </main>
    </div>
  );
}
