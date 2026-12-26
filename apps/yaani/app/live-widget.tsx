"use client";

import { useEffect, useState } from "react";

/** The real widget, framed the way another site would frame it. */
export function LiveWidget({ title, lang }: { title: string; lang: string }) {
  const [origin, setOrigin] = useState<string | null>(null);
  const [height, setHeight] = useState(420);
  useEffect(() => {
    setOrigin(window.location.origin);
    const listen = ({ origin: from, data }: MessageEvent) => {
      if (from === window.location.origin && data?.source === "yaani" && data.type === "height") setHeight(data.height);
    };
    window.addEventListener("message", listen);
    return () => window.removeEventListener("message", listen);
  }, []);
  return (
    <div className="frame">
      {origin && <iframe key={lang} title={title} src={`/widget?k=demo_loan&o=${encodeURIComponent(origin)}&demo=1`} allow="microphone; autoplay" style={{ display: "block", width: "100%", height, border: 0 }} />}
    </div>
  );
}
