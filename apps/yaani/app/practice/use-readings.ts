import { useRef, useState } from "react";
import { staysHere } from "@/lib/practice-agent";
import type { Reading, Readings } from "@/lib/practice-asked";
import type { Choice } from "@/lib/practices";

/** The agent answers after this, even if Sarvam hasn't. */
const WAIT_MS = 4_000;

/** Asks Sarvam Prism what each line asks. Without an answer in time, our own word lists read that line alone. */
export function useReadings() {
  const [readings, setReadings] = useState<Readings>(new Map());
  /** How many lines are with Sarvam now. */
  const [waiting, setWaiting] = useState(0);
  const talk = useRef(0);

  async function read(offer: Choice["kind"], line: string): Promise<Reading | undefined> {
    if (staysHere(line)) return undefined;
    const known = readings.get(line);
    if (known) return known;
    const mine = talk.current;
    setWaiting((before) => before + 1);
    const response = await fetch("/api/v1/practice/read", {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ offer, line }), signal: AbortSignal.timeout(WAIT_MS),
    }).catch(() => null);
    const reading = response?.ok ? ((await response.json().catch(() => null)) as Reading | null) : null;
    if (talk.current === mine) {
      setWaiting((before) => before - 1);
      if (reading) setReadings((before) => new Map(before).set(line, reading));
    }
    return reading ?? undefined;
  }
  /** Another offer hides other things, so nothing carries over. */
  function forget() {
    talk.current++;
    setWaiting(0);
    setReadings(new Map());
  }
  return { readings, isReading: waiting > 0, read, forget };
}
