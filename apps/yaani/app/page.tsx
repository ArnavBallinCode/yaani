import { LiveWidget } from "./live-widget";
import { OpeningCheck } from "./opening";

const SNIPPET = `<script src="https://yaani.angarkar.tech/v1.js" async defer></script>

<form action="/apply" method="post">
  <div class="yaani" data-sitekey="YOUR_SITE_KEY"></div>
  <button type="submit" disabled>Agree</button>
</form>`;

const SUMMARY_SNIPPET = `<script src="https://yaani.angarkar.tech/summary.js" async></script>`;

export default function Home() {
  return (
    <>
      <div className="site">
        <header className="nav">
          <a className="wordmark" href="/"><mark>yaani</mark></a>
          <nav><a href="#try">Try it</a><a href="#tools">Tools</a><a href="#add">For websites</a><a href="/docs">Docs</a><a href="/portal">Portal</a></nav>
        </header>
        <section className="hero">
          <div className="intro">
            <h1>The Agree button that opens only when you understand.</h1>
            <p className="lead">Yaani explains the terms that cost you money, aloud, in Hindi, Marathi or English. Then it asks a real question, and you answer in your own words.</p>
          </div>
          <OpeningCheck />
          <div className="actions"><a className="button" href="/demo/loan">Try it with your voice</a><a className="button second" href="#film">Watch the film (1:22)</a></div>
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

      <section className="site block" id="tools">
        <h2>More help, whenever you need it.</h2>
        <div className="moments">
          <div>
            <h3>Before you sign</h3>
            <ul>
              <li><a href="/compare">They promised. What does the paper say?</a><p>Say what you were told and add a photo of the paper. See each promise beside its line.</p></li>
              <li><a href="/read">Hear what could cost you</a><p>Paste any terms. Get up to five points in English or any of 13 Indian languages.</p></li>
              <li><a href="/offers">Which loan costs less?</a><p>Put two offers side by side and see what you&apos;d really repay.</p></li>
              <li><a href="/practice">Practise with a pushy loan agent</a><p>Three costs stay hidden until you ask. See which ones you find.</p></li>
              <li><a href="/lens">Ask the paper a question</a><p>Rent, insurance, gym or card terms. Every answer shows its line.</p></li>
            </ul>
          </div>
          <div>
            <h3>After you sign</h3>
            <ul>
              <li><a href="/loan">What is my loan really costing?</a><p>In our example they said 12%, and it costs 30.5%. Yaani writes the letter asking about fees you weren&apos;t told of.</p></li>
              <li><a href="/cancel">Can I still cancel?</a><p>See the days left, and put the last safe day in your calendar.</p></li>
              <li><a href="/savings">Keep track of my money</a><p>Charges, refunds and deadlines, kept only in your browser.</p></li>
            </ul>
          </div>
        </div>
      </section>

      <section className="band" id="add">
        <div className="site">
          <h2>Put it on your own page.</h2>
          <div className="ways">
            <div>
              <h3>Lock the Agree button</h3>
              <p>Add your terms, approve the questions Yaani writes, and get a site key. After a pass, your server checks a one-time token. <a href="/docs#check">See the setup guide</a>.</p>
              <pre className="snippet" tabIndex={0}><code>{SNIPPET}</code></pre>
              <div className="actions"><a className="button" href="/portal">Open the portal</a></div>
            </div>
            <div>
              <h3>Or just explain the page</h3>
              <p>One line, no sign-up. Visitors get an &ldquo;Explain this page&rdquo; button. <a href="/sample">Try it on sample terms</a>.</p>
              <pre className="snippet" tabIndex={0}><code>{SUMMARY_SNIPPET}</code></pre>
              <details>
                <summary>Use it on any site, with the Chrome extension</summary>
                <ol>
                  <li><a href="/yaani-extension.zip" download>Download the extension</a> and unzip it.</li>
                  <li>Open <code>chrome://extensions</code> and turn on Developer mode.</li>
                  <li>Choose &ldquo;Load unpacked&rdquo; and pick the unzipped folder.</li>
                  <li>Open any page with terms and press the Yaani button.</li>
                </ol>
              </details>
            </div>
          </div>
          <ul className="pages">
            <li><a href="/demo/loan"><strong>Udaan Sample Finance</strong>A ₹80,000 loan with a fee that&apos;s cut first</a></li>
            <li><a href="/demo/gym"><strong>Dumroo Sample Fitness</strong>A gym plan that costs money to leave</a></li>
            <li><a href="/demo/agreement"><strong>Udaan&apos;s full agreement</strong>The same loan inside a longer contract to read and sign</a></li>
          </ul>
        </div>
      </section>

      <footer className="site foot">
        <p>Udaan, Dumroo and the loan figures above are made up for this demo. Voice, speech and judgement by Sarvam. In a check, code works out every number, never a model. In a summary, code drops any point with a number that isn&apos;t in its marked line.</p>
        <p>Yaani shows evidence that someone understood. It isn&apos;t legal proof, and it never tells you whether to sign. <a href="/privacy">What Yaani reads and keeps</a></p>
      </footer>
    </>
  );
}
