import { publicDocs } from "@yaani/core";
import { LiveWidget } from "./live-widget";

const LOAN_SITE = process.env.YAANI_LOAN_SITE ?? "https://udaan-sample-finance.netlify.app";
const GYM_SITE = process.env.YAANI_GYM_SITE ?? "https://dumroo-sample-fitness.netlify.app";
const FEE_LINE = "A processing fee of Rs. 3,600, which is not refundable, will be deducted from the sanctioned amount before payment.";

const SNIPPET = `<script src="https://yaani.angarkar.tech/v1.js" async defer></script>

<form action="/apply" method="post">
  <div class="yaani" data-sitekey="demo_loan"></div>
  <button type="submit">Agree</button>
</form>`;

const SUMMARY_SNIPPET = `<script src="https://yaani.angarkar.tech/summary.js" async></script>`;

export default function Home() {
  const [before, after] = publicDocs["udaan-loan-v1"].terms.replace(/^\d\. /gm, "").replaceAll("\n", " ").split(FEE_LINE);
  return (
    <>
      <div className="site">
        <header className="nav">
          <a className="wordmark" href="/"><mark>yaani</mark></a>
          <nav><a href="#try">Try it</a><a href="#any">Any page</a><a href="#add">Add it to a site</a></nav>
        </header>
        <section className="hero">
          <div>
            <h1>Know what you&apos;re agreeing to, before you agree.</h1>
            <p className="lead">Yaani explains the terms that cost you money, aloud, in Hindi, Marathi or English. Then it checks you really understood. Only then does the Agree button work.</p>
            <div className="actions"><a className="button" href={LOAN_SITE}>Try it on a loan</a><a className="button second" href={GYM_SITE}>Try it on a gym</a></div>
          </div>
          <div className="clause">
            <p aria-label="Part of a sample loan agreement">{before}<mark>{FEE_LINE}</mark>{after!.split("Repayment.")[0]}</p>
            <p className="means"><span><b lang="hi">यानी</b>, what reaches your bank is</span><strong>₹76,400</strong><span>not the ₹80,000 on the poster.</span></p>
          </div>
        </section>
      </div>

      <section className="band" id="try">
        <div className="site try">
          <div>
            <h2>&ldquo;Yes, I understood&rdquo; doesn&apos;t count.</h2>
            <p className="sub">Everyone says yes to a yes-or-no question. So Yaani gives you a real situation and listens to your answer.</p>
            <div className="talk">
              <div><q>Yes, I understood.</q><p>Asks again, kindly, for your own words.</p></div>
              <div><q>₹3,600 will be short.</q><p>That&apos;s right, and Yaani moves on.</p></div>
              <div><q>Yes, it covers the fee.</q><p>Explains that one point another way, then asks with different numbers, so repeating the answer doesn&apos;t work.</p></div>
              <div><q>What&apos;s the interest rate?</q><p>Shows the exact line of the terms. It never makes one up.</p></div>
            </div>
          </div>
          <LiveWidget />
        </div>
      </section>

      <section className="site block any" id="any">
        <div>
          <h2>Too long to read? Hear what matters.</h2>
          <p className="sub">Yaani reads the page you&apos;re on and tells you up to five things that could cost you money or make it hard to leave, in English, Hindi or Marathi. It marks the exact line for each one. Select any part to have just that explained.</p>
          <div className="actions"><a className="button" href="/sample">Try it on sample terms</a></div>
        </div>
        <div className="ways">
          <h3>Your own site</h3>
          <p>One line, no sign-up. Your visitors get an &ldquo;Explain this page&rdquo; button.</p>
          <pre className="snippet" tabIndex={0}><code>{SUMMARY_SNIPPET}</code></pre>
          <h3>Any other site, with the Chrome extension</h3>
          <ol>
            <li><a href="/yaani-extension.zip" download>Download the extension</a> and unzip it.</li>
            <li>Open <code>chrome://extensions</code> and turn on Developer mode.</li>
            <li>Choose &ldquo;Load unpacked&rdquo; and pick the unzipped folder.</li>
            <li>Open any page with terms and press the Yaani button.</li>
          </ol>
        </div>
      </section>

      <section className="site block" id="add">
        <h2>Add the check to a page that asks people to agree.</h2>
        <p className="sub">One script tag and one box. When someone passes, your form gets a one-time token. Your server checks it, so a person can&apos;t skip Yaani by unlocking the button.</p>
        <pre className="snippet" tabIndex={0}><code>{SNIPPET}</code></pre>
        <ul className="pages">
          <li><a href={LOAN_SITE}><strong>Udaan Sample Finance</strong>A ₹80,000 loan with a fee that&apos;s cut first</a></li>
          <li><a href={GYM_SITE}><strong>Dumroo Sample Fitness</strong>A gym plan that costs money to leave</a></li>
        </ul>
      </section>

      <footer className="site foot">
        <p>Udaan, Dumroo and Taal are made-up companies for this demo. Voice, speech and judgement by Sarvam. In a check, code works out every number, never a model. In a summary, code drops any point with a number that isn&apos;t in its marked line.</p>
        <p>Yaani shows evidence that someone understood. It isn&apos;t legal proof, and it never tells you whether to sign. <a href="/privacy">What Yaani reads and keeps</a></p>
      </footer>
    </>
  );
}
