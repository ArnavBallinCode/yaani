"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { AFTER, BEFORE, menuText, type ToolName } from "@/lib/menu-text";
import { dirOf, htmlLang, isMore, type ReadLang } from "@/lib/summary-view";

/** The one menu, the same on every page. It opens without JavaScript; this only adds the ways to close it. */
export function Menu({ lang }: { lang: ReadLang }) {
  const box = useRef<HTMLDetailsElement>(null);
  const here = usePathname();
  const t = menuText[lang];
  const examples = isMore(lang) ? null : ({
    en: ["Try a loan step by step", "Three money lessons"],
    hi: ["लोन का उदाहरण आज़माएँ", "पैसों के तीन पाठ"],
    mr: ["कर्जाचे उदाहरण पाहा", "पैशांचे तीन धडे"],
  } as const)[lang];

  useEffect(() => {
    const close = () => { if (box.current) box.current.open = false; };
    const onPress = (event: PointerEvent) => { if (!box.current?.contains(event.target as Node)) close(); };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || !box.current?.open) return;
      close();
      box.current.querySelector("summary")?.focus();
    };
    document.addEventListener("pointerdown", onPress);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPress);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  const link = (href: string, name: string) => <li key={href}><a href={href} aria-current={href === here ? "page" : undefined}>{name}</a></li>;
  const tools = (names: readonly ToolName[]) => names.map((name) => link(`/${name}`, t.tools[name][0]));
  return (
    <details className="menu" ref={box} lang={htmlLang(lang)}>
      <summary><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M2 6h16M2 14h16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg><span>{t.menu}</span></summary>
      <nav aria-label={t.menu} dir={dirOf(lang)}>
        <div><strong>{t.before}</strong><ul>
          {examples && link("/demo", examples[0])}
          {tools(BEFORE)}
          {examples && link("/learn", examples[1])}
        </ul></div>
        <div><strong>{t.after}</strong><ul>{tools(AFTER)}</ul></div>
        <div><strong>{t.sites}</strong><ul>{link("/portal", t.portal)}{link("/docs", t.docs)}</ul></div>
      </nav>
    </details>
  );
}
