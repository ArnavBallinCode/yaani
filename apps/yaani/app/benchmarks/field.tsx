import { fieldExample, START_YEAR } from "./field-example";
import styles from "./field.module.css";

export async function FieldTest() {
  const example = await fieldExample();
  return (
    <section className={styles.story} id="field" aria-labelledby="field-title">
      <h2 id="field-title">What did “cash out” mean?</h2>
      <p>A first-time user heard his scheduled payout dates, then asked in Hindi when he could “break” the policy. Was he asking about the first payment or leaving early? He used Yaani without coaching. The recording ends during the reply.</p>
      <p>We changed Yaani to ask which event the person means. Try both choices below.</p>
      <div className={styles.sample}>
        <div className="fine">Fictional example · Start year {START_YEAR} · Calculated from sample terms</div>
        <blockquote>“{example.question}”</blockquote>
        <p>{example.prompt}</p>
        {example.answers.map(({ choice, text, quotes }) => (
          <details name="cash-out" key={choice}>
            <summary>{choice}</summary>
            <p>{text}</p>
            <div className="fine">From the sample policy</div>
            {quotes.map(quote => <blockquote key={quote}><mark>{quote}</mark></blockquote>)}
          </details>
        ))}
      </div>
      <p className="fine"><strong>Team observations.</strong> 17 people tried Yaani with their own documents. A developer also tried the embed on an NBFC loan website. We didn’t measure a completion rate or money saved.</p>
      <a href="/compare">Ask about an agreement →</a>
    </section>
  );
}
