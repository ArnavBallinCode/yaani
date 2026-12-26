import { publicDocs } from "@yaani/core";
import { LiveWidget } from "./live-widget";

const FEE_LINE = "A processing fee of Rs. 3,600, which is not refundable, will be deducted from the sanctioned amount before payment.";

const SNIPPET = `<script src="https://yaani.angarkar.tech/v1.js" async defer></script>

<form action="/apply" method="post">
  <div class="yaani" data-sitekey="YOUR_SITE_KEY"></div>
  <button type="submit" disabled>Agree</button>
</form>`;

const SUMMARY_SNIPPET = `<script src="https://yaani.angarkar.tech/summary.js" async></script>`;

export default function Home() {
  const [before, after] = publicDocs["udaan-loan-v1"].terms.replace(/^\d\. /gm, "").replaceAll("\n", " ").split(FEE_LINE);
  return (
    <>
      <div className="site">
        <header className="nav">
          <a className="wordmark" href="/"><mark>yaani</mark></a>
          <nav><a href="#try">Try it</a><a href="/compare">Compare</a><a href="/loan">Loan cost</a><a href="#any">Any page</a><a href="#add">Embed</a><a href="/docs">Docs</a><a href="/portal">Portal</a></nav>
        </header>
        <section className="hero">
          <div>
            <h1>Know what you&apos;re agreeing to, before you agree.</h1>
            <p className="lead">Yaani explains the terms that cost you money, aloud, in Hindi, Marathi or English. Then it checks you really understood. Only then does the Agree button work.</p>
            <div className="actions"><a className="button" href="/demo/loan">Try it on a loan</a><a className="button second" href="#film">Watch the film (1:22)</a><a className="button second" href="/demo/gym">Try it on a gym</a><a className="button second" href="/demo/agreement">Review a long agreement</a></div>
          </div>
          <div className="clause">
            <p aria-label="Part of a sample loan agreement">{before}<mark>{FEE_LINE}</mark>{after!.split("Repayment.")[0]}</p>
            <p className="means"><span><b lang="hi">यानी</b>, what reaches your bank is</span><strong>₹76,400</strong><span>not the ₹80,000 on the poster.</span></p>
          </div>
        </section>
      </div>

      <section className="site film" id="film" aria-labelledby="film-title">
        <h2 id="film-title">Where did ₹3,600 go?</h2>
        <p className="sub">Follow a fictional ₹80,000 loan from the fine print to the amount that reaches your bank.</p>
        <video aria-labelledby="film-title" controls playsInline preload="none" width="1920" height="1080" poster="/yaani-film.jpg" src="/yaani-film.mp4" />
        <details>
          <summary>Read the film transcript</summary>
          <p>Music plays. A fictional lender approves ₹80,000. Yaani highlights the agreement line that deducts a ₹3,600 processing fee before payment. The borrower receives ₹76,400.</p>
          <p>Each missed instalment costs ₹500. Yaani asks how much two missed payments would cost. “Yes, I understood” prompts another try. The borrower types ₹1,000 and can agree, take time to think or talk to a person.</p>
          <p>On a phone, the borrower checks the figures. The quoted annual rate is 22%. Including the fee, the annual rate is about 28.3%. Repaying ₹94,644 after receiving ₹76,400 costs ₹18,244. The results appear in English, Hindi and Marathi.</p>
          <p>Hear it. Before you sign. Yaani. Know before you agree.</p>
        </details>
      </section>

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

      <section className="site block" id="compare">
        <h2>They said one thing. What does the paper say?</h2>
        <p className="sub">Tell Yaani what the seller promised and take a photo of the paper. It puts each promise beside the line that settles it, and writes the message to send before you sign.</p>
        <div className="talk">
          <div><q>It&apos;s like a fixed deposit.</q><p><mark>This is a non-linked, participating life insurance policy. It is not a bank deposit.</mark></p></div>
          <div><q>You can take it out any time.</q><p><mark>A policy surrendered in the third year pays 35% of the total premiums paid.</mark></p></div>
        </div>
        <div className="actions"><a className="button" href="/compare">Compare a promise</a></div>
      </section>

      <section className="site block" id="loan">
        <h2>They said 12%. It costs you 30.5%.</h2>
        <p className="sub">Already have the loan? Type six numbers from your messages. Yaani works out the true yearly rate, finds fees that aren&apos;t in the Key Facts Statement, and writes the letter asking for them back.</p>
        <div className="actions"><a className="button" href="/loan">Check a loan</a><a className="button second" href="/offers">Compare two offers</a><a className="button second" href="/savings">My money records</a></div>
      </section>

      <section className="site block any" id="any">
        <div>
          <h2>Too long to read? Hear what matters.</h2>
          <p className="sub">Yaani reads the page you&apos;re on and tells you up to five things that could cost you money or make it hard to leave, in English, Hindi or Marathi. It marks the exact line for each one. Select any part to have just that explained.</p>
          <div className="actions"><a className="button" href="/read">Paste your own terms</a><a className="button second" href="/lens">Scan and ask</a><a className="button second" href="/sample">Try it on sample terms</a></div>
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
        <p className="sub">Add your terms, approve the questions Yaani writes, and get a site key. After a pass, your server checks a one-time token. <a href="/docs#check">See the setup guide</a>.</p>
        <div className="actions"><a className="button" href="/portal">Open the portal</a></div>
        <pre className="snippet" tabIndex={0}><code>{SNIPPET}</code></pre>
        <ul className="pages">
          <li><a href="/demo/loan"><strong>Udaan Sample Finance</strong>A ₹80,000 loan with a fee that&apos;s cut first</a></li>
          <li><a href="/demo/gym"><strong>Dumroo Sample Fitness</strong>A gym plan that costs money to leave</a></li>
        </ul>
      </section>

      <footer className="site foot">
        <p>Udaan, Dumroo, Taal and the insurance policy and loan figures above are made up for this demo. Voice, speech and judgement by Sarvam. In a check, code works out every number, never a model. In a summary, code drops any point with a number that isn&apos;t in its marked line.</p>
        <p>Yaani shows evidence that someone understood. It isn&apos;t legal proof, and it never tells you whether to sign. <a href="/privacy">What Yaani reads and keeps</a></p>
      </footer>
    </>
  );
}
