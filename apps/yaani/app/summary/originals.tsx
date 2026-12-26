import type { ReadLang, Summary } from "@/lib/summary-view";

interface Props {
  summary: Summary;
  lang: ReadLang;
  label: string;
  onEnglish: () => void;
}

/** Keep the original evidence available when a translation is missing.
 * Never add these quotes to the list of approved lines for playback. */
export function Originals({ summary, lang, label, onEnglish }: Props) {
  const missing = summary.points.filter(point => !point.lines[lang]);
  if (!missing.length || lang === "en") return null;
  return (
    <div className="originals">
      <details open={missing.length === summary.points.length}>
        <summary>{label} · {missing.length}</summary>
        {missing.map(({ quote }) => (
          <blockquote key={quote} lang="und" dir="auto"><mark>{quote}</mark></blockquote>
        ))}
      </details>
      <button type="button" className="plain" lang="en" dir="ltr" onClick={onEnglish}>See all in English →</button>
    </div>
  );
}
