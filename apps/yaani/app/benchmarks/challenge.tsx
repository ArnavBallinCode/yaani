"use client";

import { useState } from "react";
import type { Verdict } from "@yaani/core";
import { checkAnswer } from "./check";

const feedback: Record<Verdict | "error", string> = {
  correct: "Accepted. Your answer is within 2% of the total charge for both missed dates.",
  wrong: "Still locked. The charge applies separately on each missed date. Try adding both charges.",
  ack_only: "Still locked. Saying you understood doesn’t show how much you owe.",
  question: "Still locked. That reads like a question. Try just the total extra charge.",
  dont_know: "Still locked. Look at the fee in the highlighted line and count the missed dates.",
  unclear: "Still locked. Yaani couldn’t confirm a single answer. Try just the amount in rupees.",
  follow_up: "Still locked. How much will both missed dates cost?",
  error: "Yaani couldn’t check this answer. Check your connection and try again.",
};

export function Challenge({ question, missedGuess }: { question: string; missedGuess: string }) {
  const [answer, setAnswer] = useState("");
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);
  function edit(text: string) {
    setAnswer(text);
    setReply("");
  }
  async function check(text: string) {
    if (busy || !text.trim()) return;
    edit(text);
    setBusy(true);
    try { setReply(feedback[await checkAnswer(text)]); }
    catch { setReply(feedback.error); }
    finally { setBusy(false); }
  }
  return (
    <form className="challenge" onSubmit={event => {
      event.preventDefault();
      void check(answer);
    }}>
      <label htmlFor="answer">{question}</label>
      <button className="replay-guess" type="button" disabled={busy} onClick={() => void check(missedGuess)}>
        <strong>Test the guess that got through →</strong>
        <span>“{missedGuess}”</span>
      </button>
      <div className="examples" role="group" aria-label="Fill in a sample answer">
        {["Yes, I understood", "Maybe ₹1,000", "₹500, no, ₹1,000"].map(text =>
          <button type="button" key={text} disabled={busy} onClick={() => edit(text)}>{text}</button>)}
      </div>
      <div className="entry">
        <input id="answer" autoComplete="off" placeholder="Type an amount or a sentence" aria-describedby="sending"
          value={answer} maxLength={200} disabled={busy} onChange={event => edit(event.target.value)} />
        <button className="button" disabled={busy || !answer.trim()}>Check answer</button>
      </div>
      <p role="status">{busy ? "Checking…" : reply}</p>
      <p id="sending" className="fine">Use fictional details. Yaani checks this English answer on its server without saving it or calling Sarvam. No agreement opens here.</p>
    </form>
  );
}
