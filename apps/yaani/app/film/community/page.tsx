import { Screening } from "../screening";
import styles from "./feedback.module.css";

export const metadata = {
  title: "Four loan questions from two people | Yaani",
  description: "Hear two people ask Yaani about instalments, fees and missing paperwork. Read what other builders liked, where they got stuck and what we changed.",
  alternates: { canonical: "/film/community" },
  openGraph: { images: ["/yaani-community.jpg"] },
};

export default function CommunityFilm() {
  return (
    <Screening film="community" title="When will I get my papers back?"
      intro="Two people asked four loan questions. At 0:32, hear how Yaani responds when it can’t find a date.">
      <p className="fine">
        Shared with permission. We trimmed pauses and unrelated conversation. The voices play at their original speed.
        The two participants used different loan examples.
      </p>
      <div className="actions">
        <a className="button" href="/demo/agreement">Try the full loan agreement</a>
        <a className="button second" href="/film/field">Watch the Hindi policy test</a>
      </div>
      <section className="follow" id="feedback">
        <h2>What stood out in the loan demo</h2>
        <p>Four people gave feedback on X and Discord. One posted on both. We’ve left Discord names out of these excerpts.</p>
        <div>
          <article>
            <h3>Seeing the fee</h3>
            <p>Darsh Yadav highlighted the moment the expected deposit changed and Yaani pointed to the clause behind it.</p>
            <a href="https://x.com/_darsshh_/status/2137550647243469186">Read the public post →</a>
            <a href="/community-post.png">Open the screenshot →</a>
          </article>
          <article>
            <h3>Trying again</h3>
            <p>“When I got a question wrong, it showed me the exact line in the terms, then asked again with a new amount.”</p>
            <p>Another reviewer liked explaining the fee aloud in their own language.</p>
            <a href="/demo">Try the question →</a>
          </article>
          <article>
            <h3>Asking another question</h3>
            <p>“The interactivity is nice and it’s very easy to ask follow ups and clear doubts”</p>
            <a href="/demo/agreement">Ask about the agreement →</a>
          </article>
        </div>
      </section>
      <section className={styles.changes} id="changes" aria-labelledby="changes-title">
        <div>
          <h2 id="changes-title">Three things we changed</h2>
          <p>Two of those reviewers told us where they got stuck.</p>
          <blockquote>“When it asked "How much will be short?", the numbers I needed were gone.”</blockquote>
          <p>On the shortfall question, the course fee and deposit now stay above the answer box. If you retry, the numbers update too.</p>
          <blockquote>“it kept asking me to repeat the exact rupee number.”</blockquote>
          <p>Yaani now acknowledges a range like “maybe shayad 4–5 hazaar” and explains on screen why it needs one figure. A guess still leaves Agree locked.</p>
          <blockquote>“Also noticed "Start again" keeps text mode instead of resetting to the mic button.”</blockquote>
          <p>Starting again restores the microphone button. Recording waits for a tap and typing is still available.</p>
          <div className="actions">
            <a className="button" href="/demo/loan">Try the revised check</a>
            <a href="https://github.com/ArnavBallinCode/yaani/blob/main/docs/COMMUNITY.md">Read the field notes →</a>
          </div>
        </div>
        <figure>
          <a href="/community-shortfall.png">
            <img src="/community-shortfall.png" width="652" height="1704" loading="lazy"
              alt="Revised loan check with an estimate prompt and the ₹80,000 course fee and ₹76,400 deposit above the amount box." />
          </a>
          <figcaption>Our replay of the shortfall question on a fictional loan.</figcaption>
        </figure>
      </section>
      <section className={styles.changes} id="practice" aria-labelledby="practice-title">
        <div>
          <h2 id="practice-title">And in the practice call</h2>
          <p>A fifth builder tried the pushy loan agent and told us what it lacked.</p>
          <blockquote>“your agent kept repeated the same pushy lines to which anyone will say no.”</blockquote>
          <p>The agent now answers what you just said, and doesn’t use the same push twice in a call.</p>
          <blockquote>“Need some intelligence to figure out what the user asked and how close all those questions were to your specific question.”</blockquote>
          <p>Sarvam Prism now reads every line. On 540 new ones, Yaani heard 311 of the 327 questions about a hidden cost, up from 243. If a question only came close, the result says so and shows how to ask it straight.</p>
          <blockquote>“make the user exp more intuitive by getting rid of few things or managing them better.”</blockquote>
          <p>The page opens straight into the talk, with one list of offers and a count of what you’ve found.</p>
          <div className="actions">
            <a className="button" href="/practice">Try the practice call</a>
            <a href="https://github.com/ArnavBallinCode/yaani/blob/main/docs/EVIDENCE.md#the-practice-call">See how we tested it →</a>
          </div>
        </div>
        <figure>
          <a href="/community-practice.png">
            <img src="/community-practice.png" width="652" height="2366" loading="lazy"
              alt="The practice call. Asked “so what will I actually see in my bank?”, the made-up agent admits that ₹76,400 will arrive. Two of three hidden costs are found." />
          </a>
          <figcaption>Our replay with the made-up agent.</figcaption>
        </figure>
      </section>
      <p className="fine">These comments describe the loan demo. The <a href="/impact">two-round study</a> uses different offers. We don’t count comments, recordings or our own replays as study results.</p>
    </Screening>
  );
}
