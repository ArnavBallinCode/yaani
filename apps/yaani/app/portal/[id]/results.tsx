import { RESULTS_STEP, type LiveResults } from "@/lib/portal-view";

/** Shows a business which of its questions customers find hard, without showing any customer. */
export function CustomerResults({ results }: { results: LiveResults | null }) {
  return (
    <section aria-labelledby="results-title">
      <h2 id="results-title">How customers did</h2>
      {!results && <p className="fine">After {RESULTS_STEP} finished checks, you&apos;ll see here which questions customers find hard.</p>}
      {results && (
        <>
          <p><strong>In {results.understood} of {results.finished} finished checks, the customer answered every question right.</strong>{results.understood < results.finished && " The others were told to ask a person."}</p>
          <ol className="went">
            {results.questions.map(({ id, label, line, first, later, person }) => (
              <li key={id}>
                <h3>{label}</h3>
                <p className="fine">{line}</p>
                <dl>
                  <div><dt>First try</dt><dd>{first}</dd></div>
                  <div><dt>After another try</dt><dd>{later}</dd></div>
                  <div><dt>Needed a person</dt><dd>{person}</dd></div>
                </dl>
              </li>
            ))}
          </ol>
          <p className="fine">Yaani keeps only these numbers. They change after every {RESULTS_STEP} finished checks, so you can&apos;t tell how one customer did. Your own tries count too, and publishing different questions starts again from zero.</p>
        </>
      )}
    </section>
  );
}
