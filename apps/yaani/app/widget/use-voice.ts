import { useCallback, useEffect, useRef, useState } from "react";

const MAX_MS = 25_000;
const QUIET_MS = 1_500;
const SPEECH_LEVEL = 0.035;
const TYPES = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"];

/** Records one answer. Stops when tapped, after a pause once the person has spoken, or at 25 seconds. */
export function useRecorder(onDone: (audio: Blob) => void, onBlocked: () => void) {
  const [recording, setRecording] = useState(false);
  const stopRef = useRef<((send: boolean) => void) | null>(null);
  const meter = useRef<HTMLButtonElement>(null);

  const start = useCallback(async () => {
    if (stopRef.current) return;
    const type = typeof MediaRecorder === "undefined" ? undefined : TYPES.find((t) => MediaRecorder.isTypeSupported(t));
    if (!type || !navigator.mediaDevices) return onBlocked();
    let cancelled = false;
    stopRef.current = () => { cancelled = true; };
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }).catch(() => null);
    if (!stream) {
      stopRef.current = null;
      return onBlocked();
    }
    const release = () => stream.getTracks().forEach((track) => track.stop());
    if (cancelled) {
      stopRef.current = null;
      return release();
    }

    const recorder = new MediaRecorder(stream, { mimeType: type });
    const chunks: Blob[] = [];
    const context = new AudioContext();
    const analyser = context.createAnalyser();
    context.createMediaStreamSource(stream).connect(analyser);
    const samples = new Float32Array(analyser.fftSize);
    let send = true;
    let frame = 0;
    let spoke = false;
    let lastSound = performance.now();
    const began = lastSound;

    recorder.ondataavailable = ({ data }) => { if (data.size) chunks.push(data); };
    recorder.onstop = () => {
      cancelAnimationFrame(frame);
      release();
      void context.close();
      stopRef.current = null;
      setRecording(false);
      if (send && chunks.length) onDone(new Blob(chunks, { type: type.split(";")[0]! }));
    };
    stopRef.current = (keep) => {
      send = keep;
      if (recorder.state !== "inactive") recorder.stop();
    };
    const watch = () => {
      analyser.getFloatTimeDomainData(samples);
      const level = Math.sqrt(samples.reduce((sum, s) => sum + s * s, 0) / samples.length);
      meter.current?.style.setProperty("--level", String(Math.min(1, level * 6)));
      const now = performance.now();
      if (level > SPEECH_LEVEL) {
        spoke = true;
        lastSound = now;
      }
      if ((spoke && now - lastSound > QUIET_MS) || now - began > MAX_MS) return stopRef.current?.(true);
      frame = requestAnimationFrame(watch);
    };
    recorder.start();
    setRecording(true);
    watch();
  }, [onDone, onBlocked]);

  const stop = useCallback((send = true) => stopRef.current?.(send), []);
  useEffect(() => () => stopRef.current?.(false), []);
  return { recording, start, stop, meter };
}

const SILENCE = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=";

/** Plays recordings one after another on a single element, which phones allow after the first tap. */
export function usePlayer() {
  const element = useRef<HTMLAudioElement | null>(null);
  const run = useRef(0);
  const [speaking, setSpeaking] = useState(false);

  const stop = useCallback(() => {
    run.current++;
    element.current?.pause();
    setSpeaking(false);
  }, []);

  /** Call inside a tap. */
  const unlock = useCallback(() => {
    element.current ??= new Audio();
    element.current.src = SILENCE;
    void element.current.play().catch(() => {});
  }, []);

  /** True once everything has been heard. False if it was stopped, or the browser wants a tap first. */
  const play = useCallback(async (urls: readonly string[]): Promise<boolean> => {
    stop();
    const mine = run.current;
    const audio = (element.current ??= new Audio());
    if (urls.length === 0) return true;
    setSpeaking(true);
    for (const url of urls) {
      if (run.current !== mine) return false;
      audio.src = url;
      const ended = new Promise<void>((resolve) => { audio.onended = audio.onerror = audio.onpause = () => resolve(); });
      if (!(await audio.play().then(() => true, () => false))) {
        if (run.current === mine) setSpeaking(false);
        return false;
      }
      await ended;
    }
    if (run.current !== mine) return false;
    setSpeaking(false);
    return true;
  }, [stop]);

  useEffect(() => stop, [stop]);
  return { speaking, play, stop, unlock };
}
