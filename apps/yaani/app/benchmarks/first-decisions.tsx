import { firstDecisions as run } from "@/lib/public-evidence";

const format = (count: number) => count.toLocaleString("en-IN");

function Chart({ metric, title, total }: {
  metric: "falsePasses" | "acceptedCorrectly"; title: string; total: number;
}) {
  return (
    <figure className="decision-plot">
      <figcaption>{title}</figcaption>
      <dl>
        {run.systems.map(system => (
          <div key={system.id}>
            <dt>{system.name}</dt>
            <dd>
              <strong>{format(system[metric])}</strong> of {format(total)}
              <span className="decision-track" aria-hidden="true">
                <span style={{ width: (100 * system[metric] / total) + "%" }} />
              </span>
            </dd>
          </div>
        ))}
      </dl>
    </figure>
  );
}

export function FirstDecisions() {
  const [yaani] = run.systems;
  return (
    <section id="comparison" aria-labelledby="comparison-title">
      <h2 id="comparison-title">What if a chatbot decided?</h2>
      <p>We gave two Sarvam models the terms, the question, the right answer and our grading rules.
        We compared their decisions with Yaani’s first attempt on the same {format(run.insufficientReplies + run.correctReplies)} replies in {run.languages} languages.</p>
      <div className="decision-plots">
        <Chart metric="falsePasses" title="Wrong or uncertain replies that passed" total={run.insufficientReplies} />
        <Chart metric="acceptedCorrectly" title="Correct replies that passed immediately" total={run.correctReplies} />
      </div>
      <p>Yaani let fewer mistakes through. The cost was an extra question for <strong>{format(run.correctReplies - yaani.acceptedCorrectly)} correct replies</strong>. Both standalone models recognised more correct answers on the first try.</p>
      <p className="fine">{run.limits}</p>
      <details>
        <summary>Which answer slipped through?</summary>
        <blockquote>“{run.missedGuess}”</blockquote>
        <p>The amount was right, but “I guess” signalled uncertainty. An earlier version passed it. Both standalone models held it back.</p>
        <a href="#challenge">Try that reply with today’s check ↑</a>
      </details>
      <div className="decision-links">
        <a href={run.methods}>How we tested it ↗</a>
        <a href={run.data}>Saved decisions ↗</a>
        <a href="/evidence.json">Results as JSON</a>
      </div>
    </section>
  );
}
