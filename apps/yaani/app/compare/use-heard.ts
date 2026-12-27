import { useCallback, useState } from "react";
import type { SummaryLang } from "@/lib/summary-view";
import type { ErrorCode } from "@/lib/view";
import { useRecorder } from "../widget/use-voice";

/** Records somebody and gives back their words. The recording is not kept. */
export function useHeard(lang: SummaryLang, onWords: (words: string) => void, onError: (code: ErrorCode) => void) {
  const [isHearing, setHearing] = useState(false);
  const hear = useCallback(async (audio: Blob) => {
    setHearing(true);
    const form = new FormData();
    form.append("audio", audio);
    form.append("lang", lang);
    const response = await fetch("/api/v1/compare/told", { method: "POST", body: form }).catch(() => null);
    const reply = (await response?.json().catch(() => null)) as { text?: string; error?: ErrorCode } | null | undefined;
    setHearing(false);
    if (!response?.ok || !reply?.text) return onError(reply?.error ?? "server");
    onWords(reply.text);
  }, [lang, onWords, onError]);
  const recorder = useRecorder(useCallback((audio: Blob) => void hear(audio), [hear]), useCallback(() => onError("no_mic"), [onError]));
  return { ...recorder, isHearing };
}
