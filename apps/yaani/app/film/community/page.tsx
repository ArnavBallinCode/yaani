import { Screening } from "../screening";

export const metadata = {
  title: "Four loan questions from two people | Yaani",
  description: "Hear two people ask Yaani about instalments, fees and missing paperwork. Read what other builders liked and where they got stuck.",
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
        <h2>What other builders noticed</h2>
        <p>We summarised feedback from a separate exchange on X and Discord.</p>
        <div>
          <article>
            <h3>Guessing first made the fee stick</h3>
            <p>One builder remembered seeing the expected deposit crossed out and the mascot highlighting the exact line that changed it.</p>
            <a href="https://x.com/_darsshh_/status/2137550647243469186">Read the public post →</a>
          </article>
          <article>
            <h3>“Yes” didn’t unlock Agree</h3>
            <p>Reviewers noticed that Yaani pointed back to the terms after a mistake and used a different amount on the next try.</p>
            <a href="/demo">Try the question →</a>
          </article>
          <article>
            <h3>One question led to another</h3>
            <p>People liked asking follow-ups and hearing the early closure charge explained for every hundred rupees still owed.</p>
            <a href="/udaan-agreement.pdf">Read the fictional loan terms →</a>
          </article>
        </div>
      </section>
      <aside className="bring">
        <h2>Where people got stuck</h2>
        <p>One person lost sight of the amounts when asked how much they’d be short. Another gave a rough range in Hinglish and kept hearing the same request for an exact number. Restarting also left them in typing mode.</p>
        <p><strong>What changed in the loan demo</strong></p>
        <ul>
          <li>The course fee and deposit stay beside the shortfall question, even when the fee changes.</li>
          <li>For estimates like “maybe shayad 4–5 hazaar”, the screen explains why the check needs one amount. The range alone keeps Agree locked.</li>
          <li>Start again brings back the microphone button. You can still type. Recording waits for your tap.</li>
        </ul>
        <p><a href="/demo/loan">Try the revised loan check →</a></p>
        <a href="https://github.com/ArnavBallinCode/yaani/blob/main/docs/COMMUNITY.md">Read the field notes →</a>
      </aside>
      <p className="fine">These examples show how people asked questions. We didn’t measure completion rates, response speed or savings in these clips.</p>
    </Screening>
  );
}
