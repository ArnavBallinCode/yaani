import { useCallback, useEffect, useRef, useState } from "react";
import { hasNoSpeech } from "@/lib/no-speech";
import { resumeAt } from "@/lib/resume";
import { MOUTH_FPS, type Line } from "@/lib/view";

const MAX_MS = 25_000;
const QUIET_MS = 1_500;
const SPEECH_LEVEL = 0.035;
const TYPES = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"];

/** Check the whole recording. The level meter can miss a quiet word between animation frames. */
async function noSpeech(context: AudioContext, audio: Blob, silentTap: boolean): Promise<boolean> {
  if (!audio.size) return true;
  try {
    const decoded = await context.decodeAudioData(await audio.arrayBuffer());
    if (decoded.length === 0) return true;
    for (let i = 0; i < decoded.numberOfChannels; i++) {
      if (!hasNoSpeech(decoded.getChannelData(i), decoded.sampleRate, true)) return false;
    }
    return decoded.numberOfChannels > 0;
  } catch {
    // A double tap can produce just a container header. Otherwise leave unknown audio to STT.
    return silentTap;
  }
}

/** Records one answer. Stops when tapped, after a pause once the person has spoken, or at 25 seconds. */
export function useRecorder(onDone: (audio: Blob) => void, onBlocked: () => void, quietMs = QUIET_MS) {
  const [recording, setRecording] = useState(false);
  const stopRef = useRef<((send: boolean) => void) | null>(null);
  const meter = useRef<HTMLButtonElement>(null);

  const start = useCallback(async (onNotHeard?: () => void) => {
    if (stopRef.current) return;
    const type = typeof MediaRecorder === "undefined" ? undefined : TYPES.find((t) => MediaRecorder.isTypeSupported(t));
    if (!type || !navigator.mediaDevices?.getUserMedia) return onBlocked();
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

    // Permission can succeed even when this device can't open a recorder or analyser.
    let recorder: MediaRecorder;
    let context: AudioContext;
    let analyser: AnalyserNode;
    let opened: AudioContext | undefined;
    const blocked = () => {
      release();
      void opened?.close();
      stopRef.current = null;
      onBlocked();
    };
    try {
      recorder = new MediaRecorder(stream, { mimeType: type });
      opened = context = new AudioContext();
      analyser = context.createAnalyser();
      if (onNotHeard) analyser.fftSize = 8192;
      context.createMediaStreamSource(stream).connect(analyser);
    } catch {
      return blocked();
    }
    const chunks: Blob[] = [];
    const samples = new Float32Array(analyser.fftSize);
    const recent = samples.subarray(-2048); // Keep the meter and auto-stop on their original window.
    let send = true;
    let frame = 0;
    let spoke = false;
    let lastSound = performance.now();
    const began = lastSound;

    recorder.ondataavailable = ({ data }) => { if (data.size) chunks.push(data); };
    recorder.onstop = async () => {
      cancelAnimationFrame(frame);
      // Only trust the meter if it covers the entire tap, with no nonzero sample.
      const fits = context.state === "running" && (performance.now() - began) * context.sampleRate <= samples.length * 1000;
      if (fits && onNotHeard) analyser.getFloatTimeDomainData(samples);
      release();
      const audio = new Blob(chunks, { type: type.split(";")[0]! });
      const unheard = send && onNotHeard && await noSpeech(context, audio, fits && samples.every((s) => s === 0));
      void context.close();
      stopRef.current = null;
      setRecording(false);
      if (!send) return;
      if (unheard) onNotHeard();
      else if (audio.size) onDone(audio);
    };
    stopRef.current = (keep) => {
      send &&= keep; // Typing or leaving while decoding cancels delivery too.
      if (recorder.state !== "inactive") recorder.stop();
    };
    const watch = () => {
      analyser.getFloatTimeDomainData(samples);
      const level = Math.sqrt(recent.reduce((sum, s) => sum + s * s, 0) / recent.length);
      meter.current?.style.setProperty("--level", String(Math.min(1, level * 6)));
      const now = performance.now();
      if (level > SPEECH_LEVEL) {
        spoke = true;
        lastSound = now;
      }
      if ((spoke && now - lastSound > quietMs) || now - began > MAX_MS) return stopRef.current?.(true);
      frame = requestAnimationFrame(watch);
    };
    try {
      recorder.start();
    } catch {
      return blocked();
    }
    setRecording(true);
    watch();
  }, [onDone, onBlocked, quietMs]);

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

/** A line to say. Without `url` it runs silently for as long as the voice would take, so the pen still points. */
export interface Track {
  readonly url: string | null;
  readonly line: Line;
}

export type Playing = "off" | "on" | "paused";
const BEAT_MS = 70;

/** Says lines one after another and reports where it is, so the pen can keep up. */
export function useNarrator(onBeat: (track: Track | null, seconds: number) => void) {
  const element = useRef<HTMLAudioElement | null>(null);
  const run = useRef(0);
  const isPaused = useRef(false);
  /** Winds the line back to a whole phrase. */
  const rewind = useRef<(() => void) | null>(null);
  const [playing, setPlaying] = useState<Playing>("off");
  const [isSilent, setSilent] = useState(false);

  const stop = useCallback(() => {
    run.current++;
    isPaused.current = false;
    rewind.current = null;
    element.current?.pause();
    setPlaying("off");
  }, []);

  /** Call inside a tap. */
  const unlock = useCallback(() => {
    element.current ??= new Audio();
    element.current.src = SILENCE;
    void element.current.play().catch(() => {});
  }, []);

  const pause = useCallback((paused: boolean) => {
    isPaused.current = paused;
    setPlaying(paused ? "paused" : "on");
    const audio = element.current;
    if (paused) audio?.pause();
    else if (audio?.src && !audio.ended) void audio.play().catch(() => {});
  }, []);

  /** Goes on after an interruption. False if nothing was interrupted. */
  const carryOn = useCallback((): boolean => {
    if (!isPaused.current || !rewind.current) return false;
    rewind.current();
    pause(false);
    return true;
  }, [pause]);

  const play = useCallback(async (tracks: readonly Track[]) => {
    stop();
    const mine = run.current;
    const audio = (element.current ??= new Audio());
    if (tracks.length > 0) setPlaying("on");
    setSilent(false);
    for (const track of tracks) {
      let sounding = false;
      if (track.url) {
        audio.src = track.url;
        sounding = await audio.play().then(() => true, () => false);
        if (run.current !== mine) return;
        // An error means there is no recording. A browser that only wants a tap first leaves none.
        if (audio.error) setSilent(true);
        // It may have been interrupted while the recording was loading.
        if (isPaused.current) audio.pause();
      }
      // If sound is off, or the browser blocks it, a clock stands in for the recording.
      const length = track.line.mouth.length / MOUTH_FPS;
      let clock = 0;
      let before = performance.now();
      rewind.current = () => {
        const from = resumeAt(track.line.mouth, sounding ? audio.currentTime : clock);
        if (sounding) audio.currentTime = from;
        else clock = from;
      };
      await new Promise<void>((resolve) => {
        // A timer, because browsers stop animation frames in a frame that is scrolled off screen.
        const timer = setInterval(() => {
          const now = performance.now();
          if (!isPaused.current) clock += (now - before) / 1000;
          before = now;
          const done = sounding ? audio.ended || audio.error !== null : clock >= length;
          if (run.current !== mine || done) {
            clearInterval(timer);
            resolve();
          } else if (!isPaused.current) onBeat(track, sounding ? audio.currentTime : clock);
        }, BEAT_MS);
      });
      if (run.current !== mine) return;
    }
    rewind.current = null;
    setPlaying("off");
    onBeat(null, 0);
  }, [stop, onBeat]);

  useEffect(() => stop, [stop]);
  return { playing, isSilent, play, pause, carryOn, stop, unlock };
}
