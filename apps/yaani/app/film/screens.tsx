import styles from "./screens.module.css";

export const screens = {
  fee: ["fee.png", 1845, 1776, "Where did the fee go?", "The fictional lender highlights the deduction in the agreement. Yaani shows what reaches the borrower."],
  locked: ["locked.png", 1845, 1544, "Agree stays locked", "After “Yes, I understood”, the loan form asks the borrower to explain whether the loan covers the course."],
  choice: ["choice.png", 1845, 1883, "The borrower still decides", "After both checks, the borrower can agree, take time to think or talk to a person."],
  pair: ["listen.png", 1413, 767, "Listen for uncertainty", "Two synthetic replies mention the same late charge. One speaker hesitates between two amounts."],
  outcome: ["listen-results.png", 1413, 860, "Replay the same audio", "In this saved example, A still needs another try. B passes after the grading changes."],
} as const;

export function Screens({ title, items }: { title: string; items: (keyof typeof screens)[] }) {
  return (
    <section className={styles.screens} id="screens" aria-labelledby="screens-title">
      <h2 id="screens-title">{title}</h2>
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
