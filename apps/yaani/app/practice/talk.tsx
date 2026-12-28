import { useEffect, useRef, useState, type FormEvent } from "react";
import { MAX_LINE } from "@/lib/practice-call";
import type { PracticeCallText } from "@/lib/practice-call-text";
import type { Practice } from "@/lib/practices";
import type { Said } from "./use-call";

export function Talk({ said, isThinking = false, t }: { said: readonly Said[]; isThinking?: boolean; t: PracticeCallText }) {
  const last = useRef<HTMLLIElement>(null);
  useEffect(() => { if (said.length > 1) last.current?.scrollIntoView({ block: "nearest" }); }, [said.length]);
  return (
    <ol className="talk" aria-live="polite">
      {said.map(({ who, text }, i) => <li key={i} data-who={who} ref={i === said.length - 1 ? last : undefined}><span>{t[who]}</span><p>{text}</p></li>)}
      {isThinking && <li className="thinking"><span>{t.thinking}</span><p aria-hidden="true"><i /><i /><i /></p></li>}
    </ol>
  );
}

/** How many of the hidden costs have come out. A cost has no name here until it's found, because the name would give it away. */
export function Finds({ practice, found, t }: { practice: Practice; found: readonly boolean[]; t: PracticeCallText }) {
  return (
    <div className="finds" role="status">
      <p>{practice.count.replace("{n}", String(found.filter(Boolean).length))}</p>
      <ul>
        {practice.asks.map(({ id, name }, i) => found[i]
          ? <li key={id} data-found><span aria-hidden="true">✓</span> {name}</li>
          : <li key={id}><span aria-hidden="true">?</span><span className="sr">{t.hidden}</span></li>)}
      </ul>
    </div>
  );
}

interface ReplyProps {
  readonly t: PracticeCallText;
  /** The agent has hung up, so there's nobody to answer. */
  readonly isOver: boolean;
  readonly isWaiting: boolean;
  readonly isReady: boolean;
  /** Everything is found, so there's no reason to go on. */
  readonly isDone: boolean;
  readonly canFinish: boolean;
  readonly onSend: (text: string) => void;
  readonly onFinish: () => void;
}
export function Reply({ t, isOver, isWaiting, isReady, isDone, canFinish, onSend, onFinish }: ReplyProps) {
  const [text, setText] = useState("");
  function send(event: FormEvent) {
    event.preventDefault();
    if (!text.trim() || isWaiting) return;
    onSend(text.trim());
    setText("");
  }
  if (isOver) return <button className="primary over" autoFocus onClick={onFinish}>{t.finish}</button>;
  return (
    <>
      <form className="say" onSubmit={send}>
        <label htmlFor="say">{t.say}</label>
        <div>
          <input id="say" autoComplete="off" enterKeyHint="send" maxLength={MAX_LINE} value={text} onChange={(event) => setText(event.target.value)} />
          <button className="primary" disabled={!isReady}>{t.send}</button>
        </div>
      </form>
      {canFinish && <button className={isDone ? "primary over" : "link"} onClick={onFinish}>{t.finish}</button>}
    </>
  );
}
