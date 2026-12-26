import type { SummaryLang } from "@/lib/summary-view";
import type { View } from "@/lib/view";
import replies from "./replies.json";

export type LiveResult = { decision: "passed" | "held" | "confirm"; heard: string };

/** Send one of the six public examples through the same loan steps as the widget.
 * The saved decision never enters this check. Never agree or finish the loan. */
export async function replayFee(lang: SummaryLang, id: string, loan: number, origin: string, signal: AbortSignal,
  checking: () => void, send: typeof fetch = fetch): Promise<LiveResult> {
  if (!replies[lang].some(c => c.id === id)) throw new Error("Unknown clip");
  const request = async (path: string, init?: RequestInit) => {
    const response = await send(path, { ...init, signal, redirect: "error" });
    if (!response.ok) throw new Error("Example unavailable");
    return response;
  };
  const recording = await (await request("/replies/" + id + ".wav")).blob();
  if (recording.size === 0 || !recording.type.startsWith("audio/")) throw new Error("No example audio");
  const post = async (path: string, payload: FormData | object): Promise<View & { sampleTest?: boolean }> => {
    const body = payload instanceof FormData ? { body: payload } :
      { headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) };
    return (await request("/api/v1/sessions" + path, { method: "POST", ...body })).json();
  };
  const initial = await post("", { sitekey: "demo_loan", parent: origin, docId: "udaan-loan-v1", lang, sampleTest: true });
  if (initial.sampleTest !== true || initial.step.kind !== "guess" || initial.lang !== lang ||
    initial.docId !== "udaan-loan-v1" || !/^[\w-]{32}$/.test(initial.id)) throw new Error("No sample session");
  const path = "/" + initial.id + "/answers";
  let view = await post(path, { text: String(loan), turn: initial.turn });
  // Only advance past explanation screens. Never answer another check for the user.
  for (let i = 0; i < 4 && view.input === "continue"; i++) {
    view = await post(path, { action: "continue", turn: view.turn });
  }
  if (view.status !== "active" || view.input !== "answer" || view.step.id !== "check1") throw new Error("Wrong question");

  checking();
  const body = new FormData();
  body.set("turn", String(view.turn));
  body.set("audio", recording, "example.wav");
  const result = await post(path, body);
  if (result.status !== "active" || !result.heard?.trim() || result.turn !== view.turn + 1 ||
    result.id !== initial.id || result.lang !== lang) throw new Error("No live result");
  if (result.verdict === "correct" && result.step.id === "check2" && result.input === "answer") {
    return { decision: "passed", heard: result.heard };
  }
  if (result.step.id !== "check1" || result.verdict === "correct") throw new Error("Unexpected step");
  return { decision: result.input === "confirm" ? "confirm" : "held", heard: result.heard };
}
