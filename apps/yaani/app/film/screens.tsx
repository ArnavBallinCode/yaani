import styles from "./screens.module.css";

export const screens = {
  fee: ["fee.png", 1845, 1776, "Where did the fee go?", "The fictional lender highlights the deduction in the agreement. Yaani shows what reaches the borrower."],
  locked: ["locked.png", 1845, 1544, "Agree stays locked", "After “Yes, I understood”, the loan form asks the borrower to explain whether the loan covers the course."],
  choice: ["choice.png", 1845, 1883, "The borrower still decides", "After both checks, the borrower can agree, take time to think or talk to a person."],
  pair: ["listen.png", 1413, 767, "Listen for uncertainty", "Two synthetic replies mention the same late charge. One speaker hesitates between two amounts."],
  outcome: ["listen-results.png", 1413, 860, "Replay the same audio", "In this saved example, A still needs another try. B passes after the grading changes."],
  offers: ["offers.png", 1644, 1389, "Compare the full cost", "Fictional offer B has a smaller monthly payment and costs more over the whole loan."],
  meanings: ["policy-choices.png", 1308, 1071, "What does cashing out mean?", "Yaani asks which of two events the person means on a separate fictional policy."],
  date: ["policy-date.png", 1386, 1108, "First scheduled payout", "The fictional policy lists a term and a payout period. Yaani highlights both lines beneath the calculated date."],
  exit: ["policy-exit.png", 1386, 901, "Closing early", "The sample only gives a value for one year. Yaani says it cannot verify the earliest exit date."],
  term: ["field-payout.jpg", 1280, 720, "The policy term", "Still from the field recording. A close-up shows the lines for the term and the payout period."],
  timeline: ["field-dates.jpg", 1280, 720, "The dates he heard", "Still from the field recording. The Hindi timeline highlights the first scheduled payout."],
} as const;

export function Screens({ title, items, id = "screens" }: { title: string; items: (keyof typeof screens)[]; id?: string }) {
  return (
    <section className={styles.screens} id={id} aria-labelledby={id + "-title"}>
      <h2 id={id + "-title"}>{title}</h2>
      <p>Open any screenshot at full size.</p>
      <div className={styles.row}>
        {items.map(key => {
          const [file, width, height, heading, alt] = screens[key];
          return (
            <figure key={key}>
              <a href={`/screens/${file}`}>
                <img loading="lazy" decoding="async" width={width} height={height} src={`/screens/${file}`} alt={alt} />
                <span>{heading} <span aria-hidden="true">↗</span></span>
              </a>
            </figure>
          );
        })}
      </div>
    </section>
  );
}
