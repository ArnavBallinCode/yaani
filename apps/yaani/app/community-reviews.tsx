"use client";

import { useEffect, useRef, useState } from "react";
import type { SummaryLang } from "@/lib/summary-view";
import styles from "./community-reviews.module.css";

// One summary per reviewer. The public poster also gave feedback on Discord.
// See docs/COMMUNITY.md for the original sources and follow-up requests.
const reviews = [
  {
    post: "https://x.com/_darsshh_/status/2137550647243469186",
    en: "Guessing the deposit first and seeing the fee highlighted made the loan terms click.",
    hi: "पहले खाते में आने वाली रकम का अंदाज़ा लगाने और फिर फ़ीस की लाइन देखने से लोन की शर्तें साफ़ हो गईं।",
    mr: "आधी खात्यात किती पैसे येतील याचा अंदाज घेतला. मग शुल्काची ओळ पाहिल्यावर कर्जाच्या अटी समजल्या.",
  },
  {
    en: "After a wrong answer, Yaani showed the exact line and tried a new amount.",
    hi: "गलत जवाब देने पर Yaani ने सही लाइन दिखाई और नई रकम के साथ फिर पूछा।",
    mr: "उत्तर चुकल्यावर Yaani ने नेमकी ओळ दाखवली आणि रक्कम बदलून पुन्हा विचारलं.",
  },
  {
    en: "It was easy to ask a follow-up question and clear up a doubt right away.",
    hi: "जवाब सुनकर अगला सवाल पूछना और अपनी शंका दूर करना आसान था।",
    mr: "उत्तर ऐकून पुढचा प्रश्न विचारणं आणि लगेच शंका दूर करणं सोपं होतं.",
  },
  {
    en: "The reviewer liked explaining the fee in their own language before Agree unlocked.",
    hi: "ख़ास बात ये थी कि सहमति देने से पहले अपनी भाषा में फ़ीस समझानी पड़ी।",
    mr: "संमती देण्याआधी स्वतःच्या भाषेत शुल्क समजावून सांगावं लागलं, हे खास वाटलं.",
  },
];

const labels = {
  en: { title: "Community reviews", summary: "Summary", previous: "Previous review", next: "Next review", pause: "Pause reviews", play: "Play reviews" },
  hi: { title: "लोगों की राय", summary: "सार", previous: "पिछली राय", next: "अगली राय", pause: "राय बदलना रोकें", play: "राय बदलना शुरू करें" },
  mr: { title: "लोकांची मतं", summary: "सारांश", previous: "मागचं मत", next: "पुढचं मत", pause: "मतं बदलणं थांबवा", play: "मतं बदलणं सुरू करा" },
};

export function CommunityReviews({ lang }: { lang: SummaryLang }) {
  const t = labels[lang];
  const section = useRef<HTMLElement>(null);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState<boolean | null>(null);
  const [visible, setVisible] = useState(false);
  const [hover, setHover] = useState(false);

  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setPlaying(!motion.matches);
    sync();
    motion.addEventListener("change", sync);
    const observer = new IntersectionObserver(([entry]) => setVisible(!!entry?.isIntersecting));
    observer.observe(section.current!);
    return () => {
      observer.disconnect();
      motion.removeEventListener("change", sync);
    };
  }, []);

  const rotating = playing && visible && !hover;
  useEffect(() => {
    if (!rotating) return;
    const timer = window.setInterval(() => setIndex(i => (i + 1) % reviews.length), 4000);
    return () => window.clearInterval(timer);
  }, [rotating]);

  function move(direction: number) {
    setPlaying(false);
    setIndex(i => (i + direction + reviews.length) % reviews.length);
  }

  return (
    <section ref={section} id="reviews" className={styles.reviews} aria-labelledby="reviews-title"
      onFocus={event => { if (event.target.matches(":focus-visible")) setPlaying(false); }}>
      <div className={styles.heading}>
        <svg aria-hidden="true" width="72" height="56" viewBox="0 0 72 56" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" fill="none">
          <g transform="rotate(-6 24 23)">
            <path fill="#b7ccff" d="M12 6h26a8 8 0 0 1 8 8v12a8 8 0 0 1-8 8H21L9 43l2-9a8 8 0 0 1-7-8V14a8 8 0 0 1 8-8Z" />
            <path d="M13 16h23M13 23h11" />
          </g>
          <g transform="rotate(6 48 34)">
            <path fill="#ffdf50" d="M36 20h23a8 8 0 0 1 8 8v9a8 8 0 0 1-7 8l2 7-11-7H36a8 8 0 0 1-8-8v-9a8 8 0 0 1 8-8Z" />
            <path d="m41 32 5 5 9-10" />
          </g>
          <path d="m53 12 3-7m3 10 7-3" />
        </svg>
        <h2 id="reviews-title">{t.title}</h2>
      </div>
      <div className={styles.slides} aria-live={rotating ? "off" : "polite"} aria-atomic="true"
        onPointerEnter={e => { if (e.pointerType === "mouse") setHover(true); }}
        onPointerLeave={() => setHover(false)}>
        {reviews.map((review, i) => (
          <div key={review.en} aria-hidden={index !== i}>
            <p>{review[lang]}</p>
            <div className={styles.source}>
              {review.post ? <a href={review.post}>Darsh Yadav · X ↗</a> : "Discord"} · {t.summary}
            </div>
          </div>
        ))}
      </div>
      <div className={styles.controls} aria-hidden={playing === null}>
        <span>{index + 1} / {reviews.length}</span>
        <button type="button" aria-label={t.previous} onClick={() => move(-1)}>
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m15 5-7 7 7 7" /></svg>
        </button>
        <button type="button" aria-label={playing ? t.pause : t.play} onClick={() => setPlaying(!playing)}>
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" stroke="none">
            <path d={playing ? "M6 4h4v16H6zM14 4h4v16h-4z" : "M6 3v18l14-9z"} />
          </svg>
        </button>
        <button type="button" aria-label={t.next} onClick={() => move(1)}>
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m9 5 7 7-7 7" /></svg>
        </button>
      </div>
    </section>
  );
}
