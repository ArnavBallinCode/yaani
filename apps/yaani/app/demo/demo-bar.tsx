import styles from "./demo-bar.module.css";

export function DemoBar() {
  return (
    <header className={styles.bar}>
      <div>
        <a href="/#examples"><span aria-hidden="true">←</span> All examples</a>
        <p>Fictional demo <span>· No money moves</span></p>
        <a href="/"><mark>yaani</mark></a>
      </div>
    </header>
  );
}
