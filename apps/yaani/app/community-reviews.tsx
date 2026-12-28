"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { SummaryLang } from "@/lib/summary-view";
import styles from "./community-reviews.module.css";

// One summary per reviewer. The public poster also gave feedback on Discord.
// See docs/COMMUNITY.md for the original sources and follow-up requests.
const reviews = [
  {
    avatar: "shades", source: "Darsh Yadav · X",
    topic: { en: "The fee reveal", hi: "फ़ीस का पता चला", mr: "शुल्क समजलं" },
    en: "Guessing the deposit first made the highlighted fee easier to remember.",
    hi: "पहले खाते में आने वाली रकम का अंदाज़ा लगाने और फिर फ़ीस की लाइन देखने से लोन की शर्तें साफ़ हो गईं।",
    mr: "आधी खात्यात किती पैसे येतील याचा अंदाज घेतला. मग शुल्काची ओळ पाहिल्यावर कर्जाच्या अटी समजल्या.",
  },
  {
    avatar: "frames", source: "Discord",
    topic: { en: "Trying again", hi: "दोबारा कोशिश", mr: "पुन्हा प्रयत्न" },
    en: "A simple yes didn’t count. After a mistake, Yaani showed the exact line and asked again with a new amount.",
    hi: "सिर्फ़ हाँ कहने से काम नहीं चला। जवाब चूका तो Yaani ने सही लाइन दिखाई और नई रकम के साथ फिर पूछा।",
    mr: "फक्त हो म्हणून भागलं नाही. उत्तर चुकल्यावर Yaani ने नेमकी ओळ दाखवली आणि रक्कम बदलून पुन्हा विचारलं.",
  },
  {
    avatar: "headphones", source: "Discord",
    topic: { en: "Follow-up questions", hi: "अगला सवाल", mr: "पुढचा प्रश्न" },
    en: "It was easy to ask a follow-up question and clear up a doubt right away.",
    hi: "जवाब सुनकर अगला सवाल पूछना और अपनी शंका दूर करना आसान था।",
    mr: "उत्तर ऐकून पुढचा प्रश्न विचारणं आणि लगेच शंका दूर करणं सोपं होतं.",
  },
  {
    avatar: "cap", source: "Discord",
    topic: { en: "Speaking back", hi: "अपनी भाषा में", mr: "आपल्या भाषेत" },
    en: "What stood out was having to explain the fee in your own language before you could agree.",
    hi: "ख़ास बात ये थी कि सहमति देने से पहले अपनी भाषा में फ़ीस समझानी पड़ी।",
    mr: "संमती देण्याआधी स्वतःच्या भाषेत शुल्क समजावून सांगावं लागलं, हे खास वाटलं.",
  },
];

const labels = {
  en: { title: "What people noticed", summary: "Four reviews, summarised", change: "One person lost sight of the amounts.", fix: "Now the course fee and deposit stay beside the answer box.", previous: "Previous review", next: "Next review", pause: "Pause reviews", play: "Play reviews" },
  hi: { title: "लोगों की राय", summary: "चार लोगों की राय का सार", change: "आपके सुझाव पर", fix: "अब जवाब देते समय कोर्स की फ़ीस और खाते में आने वाली रकम दोनों दिखती हैं।", previous: "पिछली राय", next: "अगली राय", pause: "राय बदलना रोकें", play: "राय बदलना शुरू करें" },
  mr: { title: "लोकांची मतं", summary: "चार मतांचा सारांश", change: "तुमच्या सूचनेनुसार", fix: "आता उत्तर देताना कोर्सची फी आणि खात्यात येणारी रक्कम दोन्ही दिसतात.", previous: "मागचं मत", next: "पुढचं मत", pause: "मतं बदलणं थांबवा", play: "मतं बदलणं सुरू करा" },
};

export function CommunityReviews({ lang }: { lang: SummaryLang }) {
  const t = labels[lang];
  const section = useRef<HTMLElement>(null);
  const strip = useRef<HTMLUListElement>(null);
  const slideRef = useRef<Animation | null>(null);
  const touch = useRef<React.Touch | null>(null);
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

  const scrolling = playing && visible && !hover;

  // The strip is one review wide. Its children extend into the viewport.
  // At the seam we move the first item to the back without cloning any reviews.
  useLayoutEffect(() => {
    if (!playing) return;
    const row = strip.current!;
    const phone = matchMedia("(max-width: 679px)").matches;
    // On a phone leave the whole review still for four seconds between moves.
    const slide = row.animate([
      { transform: "translateX(0)", offset: phone ? 0.8 : 0 },
      { transform: "translateX(-100%)" },
    ], { duration: phone ? 5000 : 11000, fill: "forwards" });
    slide.pause();
    slide.onfinish = () => setIndex(i => (i + 1) % reviews.length);
    slideRef.current = slide;
    return () => {
      slide.onfinish = null;
      slide.cancel();
      slideRef.current = null;
    };
  }, [index, playing]);

  useLayoutEffect(() => {
    if (scrolling) slideRef.current?.play();
    else slideRef.current?.pause();
  }, [scrolling, index]);

  function move(direction: number) {
    setPlaying(false);
    setIndex(i => (i + direction + reviews.length) % reviews.length);
  }

  return (
    <section ref={section} id="reviews" className={styles.reviews} aria-labelledby="reviews-title"
      onFocus={event => { if (event.target.matches(":focus-visible")) setPlaying(false); }}>
      <div className={styles.heading}>
        <div>
          <h2 id="reviews-title">{t.title}</h2>
          <p>
            {t.summary} · <a href="https://x.com/_darsshh_/status/2137550647243469186">X ↗</a> ·{" "}
            <a href="https://discord.com/channels/1273898584864985098/1534487423289921598/1587105096355938304">Discord ↗</a>
          </p>
        </div>
        <div className={styles.controls} aria-hidden={playing === null}>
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
      </div>
      <div className={styles.viewport}
        onPointerEnter={e => { if (e.pointerType === "mouse") setHover(true); }}
        onPointerLeave={() => setHover(false)}
        onTouchStart={e => { touch.current = e.touches.length === 1 ? e.touches[0]! : null; }}
        onTouchEnd={e => {
          const start = touch.current;
          touch.current = null;
          const end = e.changedTouches[0];
          if (!start || !end || start.identifier !== end.identifier) return;
          const dx = end.clientX - start.clientX;
          if (Math.abs(dx) > Math.max(40, Math.abs(end.clientY - start.clientY))) move(dx < 0 ? 1 : -1);
        }}>
        <ul className={styles.strip} ref={strip}>
          {reviews.map((review, i) => (
            <li key={review.en} aria-current={index === i || undefined} style={{ order: (i - index + reviews.length) % reviews.length }}>
              <p>{review[lang]}</p>
              <div className={styles.source}>
                <img src={`/reviews/${review.avatar}.svg`} width="46" height="46" alt="" />
                <div><strong>{review.topic[lang]}</strong>{review.source}</div>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <span className={styles.announcement} aria-live="polite">
        {playing === false && reviews[index]![lang]}
      </span>
      <div className={styles.change}>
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
        <p>
          <strong>{t.change}</strong> {t.fix}{" "}
          <a href="/film/community#changes" hrefLang="en">
            {{ en: "See all three fixes", hi: "तीनों बदलाव देखें", mr: "तिन्ही बदल पाहा" }[lang]} →
          </a>
        </p>
      </div>
    </section>
  );
}
