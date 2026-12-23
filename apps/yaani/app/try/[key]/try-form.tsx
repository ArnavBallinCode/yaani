"use client";

import { useEffect, useRef, useState } from "react";

export function TryForm({ siteKey }: { siteKey: string }) {
  const form = useRef<HTMLFormElement>(null);
  const [passed, setPassed] = useState(false);
  useEffect(() => {
    const box = form.current!;
    const agreed = (event: Event) => {
      event.preventDefault();
      setPassed(true);
    };
    box.addEventListener("yaani:agree", agreed);
    return () => box.removeEventListener("yaani:agree", agreed);
  }, []);
  return (
    <form ref={form} onSubmit={(event) => event.preventDefault()}>
      <div className="yaani frame" data-sitekey={siteKey} />
      {passed && <p className="note" role="status">The check passed. On your website, the form would be sent now, and your server would confirm it with Yaani.</p>}
    </form>
  );
}
