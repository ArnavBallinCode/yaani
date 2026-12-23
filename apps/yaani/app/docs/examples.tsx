"use client";

import { useEffect, useState } from "react";

export function Snippet({ code, label }: { code: string; label: string }) {
  const [status, setStatus] = useState("");
  useEffect(() => {
    if (!status) return;
    const timer = setTimeout(() => setStatus(""), 3000);
    return () => clearTimeout(timer);
  }, [status]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setStatus("Copied");
    } catch {
      setStatus("Select the code and copy it manually.");
    }
  }

  return (
    <div className="example">
      <div><span>{label}</span><span role="status">{status}</span>
        <button type="button" onClick={copy} aria-label={`Copy ${label}`}>Copy</button>
      </div>
      <pre tabIndex={0}><code>{code}</code></pre>
    </div>
  );
}

export function SummaryExample() {
  const [inline, setInline] = useState(false);
  const [scoped, setScoped] = useState(false);
  const code = [
    inline && '<div class="yaani-summary"></div>',
    scoped && '<article data-yaani-terms>\n  <!-- Put your terms here -->\n</article>',
    '<script src="https://yaani.angarkar.tech/summary.js" async></script>',
  ].filter(Boolean).join("\n");

  return (
    <>
      <div className="options">
        <label><input type="checkbox" checked={inline} onChange={e => setInline(e.target.checked)} /> Place the button inline</label>
        <label><input type="checkbox" checked={scoped} onChange={e => setScoped(e.target.checked)} /> Read one section</label>
      </div>
      <Snippet key={code} code={code} label="Summary HTML" />
    </>
  );
}
