import { useEffect, useRef, useState } from "react";
import { CALL_SECONDS } from "@/lib/practice-call";
import type { SummaryLang } from "@/lib/summary-view";

export interface Said { readonly who: "you" | "lender"; readonly text: string }
type Stage = "idle" | "calling" | "on" | "done";
type Problem = "mic" | "closed" | null;

const SPOKEN = { en: "English", hi: "Hindi", mr: "Marathi" } as const;
const CONNECT_SECONDS = 10;
/** Our server knows the real agent. These only fill the path that Sarvam's SDK builds. */
const HERE = { org_id: "yaani", workspace_id: "yaani", app_id: "practice" };

/** One voice call. It always ends: by the person, the agent, the clock, or leaving the page. */
export function useCall(onSaid: (said: Said) => void) {
  const [stage, setStage] = useState<Stage>("idle");
  const [problem, setProblem] = useState<Problem>(null);
  const [left, setLeft] = useState(CALL_SECONDS);
  const end = useRef<(() => void) | null>(null);
  const said = useRef(onSaid);
  said.current = onSaid;

  useEffect(() => {
    const leave = () => end.current?.();
    window.addEventListener("pagehide", leave);
    return () => {
      window.removeEventListener("pagehide", leave);
      leave();
    };
  }, []);

  async function start(lang: SummaryLang) {
    if (end.current) return;
    setProblem(null);
    setStage("calling");
    setLeft(CALL_SECONDS);
    let isOver = false;
    let clock: ReturnType<typeof setInterval> | undefined;
    let hangUp = () => {};
    const finish = (next: Stage, why: Problem = null) => {
      if (isOver) return;
      isOver = true;
      clearInterval(clock);
      hangUp();
      end.current = null;
      setProblem(why);
      setStage(next);
    };
    end.current = () => finish("done");
    try {
      // Ask for the microphone first, so that a refusal never uses up a paid call.
      (await navigator.mediaDevices.getUserMedia({ audio: true })).getTracks().forEach((track) => track.stop());
    } catch {
      finish("idle", "mic");
      return;
    }
    try {
      const { AgentState, BrowserAudioInterface, ConversationAgent, InteractionType } = await import("@sarvam/voice-agents-sdk/browser");
      if (isOver) return;
      const agent = new ConversationAgent({
        apiKey: "",
        baseUrl: "/api/v1/practice/",
        audioInterface: new BrowserAudioInterface(16_000),
        config: { ...HERE, user_identifier: crypto.randomUUID(), user_identifier_type: "custom", interaction_type: InteractionType.CALL, input_sample_rate: 16_000, output_sample_rate: 16_000, initial_language_name: SPOKEN[lang] as never },
        transcriptCallback: async ({ role, content }) => { if (!isOver && content.trim()) said.current({ who: `${role}` === "user" ? "you" : "lender", text: content }); },
        stateCallback: (state) => { if (state === AgentState.ERROR) finish("idle", "closed"); },
        endCallback: async () => finish("done"),
      });
      hangUp = () => { void agent.stop().catch(() => {}); };
      // The clock starts before the call does, so a slow connection can only make the call shorter.
      const stopAt = Date.now() + CALL_SECONDS * 1000;
      clock = setInterval(() => {
        const seconds = Math.max(0, Math.ceil((stopAt - Date.now()) / 1000));
        setLeft(seconds);
        if (seconds === 0) finish("done");
      }, 250);
      await agent.start();
      if (isOver) return hangUp();
      if (!(await agent.waitForConnect(CONNECT_SECONDS))) return finish("idle", "closed");
      if (isOver) return;
      setStage("on");
      void agent.waitForDisconnect().then(() => finish("done"));
    } catch {
      finish("idle", "closed");
    }
  }
  return { stage, problem, left, start, stop: () => end.current?.(), reset: () => { setStage("idle"); setProblem(null); } };
}
