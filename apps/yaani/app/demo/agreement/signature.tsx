"use client";

import { useEffect, useRef, useState } from "react";
import { useReady } from "@/lib/use-ready";

export function Signature({ lifetime }: { lifetime: number }) {
  const form = useRef<HTMLFormElement>(null);
  const [state, setState] = useState<"ready" | "open" | "passed" | "expired">("ready");
  const ready = useReady();
  const [read, setRead] = useState(false);

  useEffect(() => {
    const host = form.current!;
    let timer: ReturnType<typeof setTimeout>;
    function reset() {
      clearTimeout(timer);
      const field = host.querySelector<HTMLInputElement>('input[name="yaani-response"]');
      if (field) field.value = "";
      const frame = host.querySelector("iframe");
      if (frame) frame.src = frame.src;
      setState("expired");
    }
    function passed(event: Event) {
      // The loader normally submits immediately. Signing is a separate choice here.
      event.preventDefault();
      setState("passed");
      clearTimeout(timer);
      timer = setTimeout(reset, lifetime);
    }
    function restore(event: PageTransitionEvent) {
      if (event.persisted) {
        clearTimeout(timer);
        setRead(false);
        setState("ready");
      }
    }
    host.addEventListener("yaani:agree", passed);
    window.addEventListener("pageshow", restore);
    return () => {
      clearTimeout(timer);
      host.removeEventListener("yaani:agree", passed);
      window.removeEventListener("pageshow", restore);
    };
  }, [lifetime]);

  function toggle() {
    if (state !== "open") {
      setState("open");
      return;
    }
    // Stop any playback or microphone stream when cancelling the check.
    const frame = form.current?.querySelector("iframe");
    if (frame) frame.src = frame.src;
    setState("ready");
  }

  useEffect(() => {
    if (state === "open") form.current?.scrollIntoView({ block: innerWidth < 1000 ? "start" : "nearest" });
    if (state === "passed") form.current?.querySelector<HTMLElement>(".verified")?.focus();
  }, [state]);

  const passed = state === "passed";
  return (
    <form ref={form} action="/demo/agreement/apply" method="post">
      {state !== "open" && <>
        {!passed && <label className="acknowledge">
          <input type="checkbox" checked={read} onChange={event => setRead(event.target.checked)} />
          I’ve read and understood this agreement
        </label>}
        <p role="status">{passed ? "Both questions answered. You can still walk away. Signing here is a simulation." :
          read ? "Still locked. Can you cover the bill? What happens if you miss a payment?" :
          "Try ticking the box. Signing stays locked until you answer two loan questions correctly."}</p>
        {!passed && <p>Listen or type in your language. Yaani highlights each line in <a href="#schedule">Section B</a>.</p>}
      </>}
      <div className="seal">
        <div aria-live="polite">
          {passed ? <strong className="verified" tabIndex={-1}>✓ Loan check complete</strong> :
            <button type="button" disabled={!ready} aria-expanded={state === "open"} aria-controls="loan-check"
              onClick={toggle}>
              <span aria-hidden="true">{state === "open" ? "−" : "→"}</span>
              {state === "expired" ? "Expired · Check again" : state === "open" ? "Cancel check" : "Check my understanding"}
            </button>}
          <b><mark>yaani</mark></b>
        </div>
        <div hidden={state !== "open"} id="loan-check">
          <div className="yaani" data-sitekey="demo_loan" />
        </div>
      </div>
      <noscript>Enable JavaScript to start the check.</noscript>
      <button type="submit" disabled={!passed}>I understand and sign</button>
      {passed && <a href="/read">Leave without signing and check my own document →</a>}
    </form>
  );
}
