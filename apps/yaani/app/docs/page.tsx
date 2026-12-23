import type { Metadata } from "next";
import { Snippet, SummaryExample } from "./examples";
import "./docs.css";

export const metadata: Metadata = {
  title: "Developer docs | Yaani",
  description: "Add a spoken summary to a page or check understanding before a form is submitted.",
};

const check = `<form action="/apply" method="post">
  <div class="yaani" data-sitekey="YOUR_SITE_KEY"></div>
  <button type="submit" disabled>Agree</button>
</form>
<script src="https://yaani.angarkar.tech/v1.js" defer></script>`;

const verify = `// Node.js · Call from your POST /apply handler
async function verified(formData) {
  const token = formData.get("yaani-response");
  const { YAANI_SECRET, DOC_ID, DOC_HASH } = process.env;
  if (!token || !YAANI_SECRET || !DOC_ID || !DOC_HASH) return false;

  try {
    const res = await fetch("https://yaani.angarkar.tech/api/v1/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ secret: YAANI_SECRET, response: token }),
      signal: AbortSignal.timeout(8000)
    });
    if (!res.ok) return false;
    const result = await res.json();
    return result.success === true &&
      result.doc_id === DOC_ID && result.doc_hash === DOC_HASH;
  } catch {
    return false;
  }
}`;

export default function Docs() {
  return (
    <div className="site devdocs">
      <header className="nav">
        <a className="wordmark" href="/"><mark>yaani</mark></a>
        <nav><a href="#summary">Summary</a><a href="#check">Form check</a></nav>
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
          <p><strong>Setup required.</strong> Only the sample sites are registered today. Your site needs an approved origin, a prepared document with graded questions and its own site key.</p>
          <Snippet code={check} label="Form HTML" />
          <details>
            <summary>Required server setup</summary>
            <p>On a self-hosted instance, register the exact origin, document ID and secret environment variable in <code>apps/yaani/lib/sites.ts</code>. Replace the Yaani host in both snippets and use your public site key in the form.</p>
            <p>Keep <code>YAANI_SECRET</code> on the server. Set <code>DOC_ID</code> and <code>DOC_HASH</code> from the document you show. The hash is <code>sha256:</code> followed by the lowercase SHA-256 hex digest of the exact terms in UTF-8.</p>
            <Snippet code={verify} label="Node.js verification" />
            <p>Accept only if <code>await verified(formData)</code> returns true. Tokens work once and expire after five minutes. If verification fails, keep the form locked and offer a fresh check.</p>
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
