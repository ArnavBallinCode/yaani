// The README's header: someone answers aloud, the marker finds the fee, and the Agree button opens.
import { character } from "./character.mjs";
import { makeType } from "./letters.mjs";
import { INK, LOCKED, MARKER, PEN, picture, SOFT, THEMES } from "./look.mjs";

const HEAD = ["The Agree", "button that", "opens only when", "you understand."];
// Clauses 1 and 2 of the sample loan, word for word.
const CLAUSES = ["1. Loan amount. The sanctioned loan amount is Rs. 80,000.", "2. Processing fee. A processing fee of Rs. 3,600, which is not refundable, will be deducted from the sanctioned amount before payment."];
const FEE = "A processing fee of";
const LAYOUTS = {
  wide: { w: 1280, h: 620, word: [64, 73, 40], head: { x: 60, y: 212, size: 84, step: 83 }, foot: [64, 572, 27], sheet: [688, 40, 536, 540], pad: 36, title: 21, print: 21, step: 32, ask: 28, big: 70, sum: 22, pen: 2.15, button: 74 },
  phone: { w: 640, h: 1110, word: [36, 78, 40], head: { x: 32, y: 182, size: 82, step: 80 }, foot: [36, 492, 28], sheet: [20, 530, 600, 560], pad: 32, title: 26, print: 27, step: 39, ask: 33, big: 74, sum: 26, pen: 2.05, button: 78 },
};

// One go, in seconds.
const LOOP = 14;
const T = { hear: 1.5, say: 1.85, heard: 2.75, fold: 3, off: 3.45, down: 4.1, mark: 4.35, lift: 6.5, home: 7.05, stand: 7.4, answer: 7.55, open: 8.2, cheer: 8.2, calm: 9.8, reset: 13.55 };
const percent = (s) => `${+((s / LOOP) * 100).toFixed(2)}%`;
const frames = (name, stops) => `@keyframes ${name}{${stops.map(([s, css]) => `${[s].flat().map(percent).join()}{${css}}`).join("")}}`;
const eased = (curve) => `;animation-timing-function:${curve}`;
const GLIDE = eased("cubic-bezier(.45,.05,.4,1)"), STEADY = eased("linear"), JUMP = eased("step-end"), UP = eased("cubic-bezier(.2,.7,.5,1)"), DOWN = eased("cubic-bezier(.5,0,.8,.3)");
const move = (x, y) => `transform:translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
const OPENED = "transform:translate(1.5px,-3.4px) rotate(18deg)";

/** Shown only between these times. */
function during(name, spans) {
  const cuts = [[0, spans.some(([from]) => from === 0)], ...spans.flatMap(([from, to]) => [...(from > 0 ? [[from, true]] : []), ...(to < LOOP ? [[to, false]] : [])])];
  const shown = (on) => `opacity:${on ? 1 : 0}`;
  return frames(name, [...cuts.map(([s, on]) => [s, shown(on)]), [LOOP, shown(cuts.at(-1)[1])]]);
}

/** The agreement's lines, and where the fee's sentence sits, so that the marker lands on it exactly. */
function agreement(t, L) {
  const [x, top, wide] = L.sheet, left = x + L.pad, print = { size: L.print, weight: 400 };
  const rows = [t.text("Sample loan agreement", { x: left, y: top + 44, size: L.title, weight: 650, fill: INK })], marks = [];
  let y = top + 44 + L.step + 6;
  for (const clause of CLAUSES) {
    let isFee = false;
    // An amount never breaks across lines.
    for (const line of t.wrap(clause.replace(/Rs\. /g, "Rs.\u00a0"), print, wide - 2 * L.pad)) {
      const from = line.indexOf(FEE);
      isFee ||= from >= 0;
      if (isFee) marks.push([left + (from > 0 ? t.width(line.slice(0, from), print) : 0) - 4, left + t.width(line, print) + 4, y - L.print * 0.31]);
      rows.push(t.text(line, { x: left, y, ...print, fill: isFee ? INK : SOFT }));
      y += L.step;
    }
    y += 6;
  }
  return { rows: rows.join(""), marks, end: y };
}

/** The question, the answer someone says under it, and the sum that takes their place. */
function talk(t, L, x, mid, room) {
  const bold = { size: L.ask, weight: 700, track: -0.015 }, line = L.ask * 1.15;
  const lines = t.wrap("You borrow ₹80,000. How much reaches your bank?", bold, room);
  const top = mid - (lines.length * line + L.ask * 1.75) / 2, y = top + lines.length * line + L.ask * 1.35, mic = L.ask / 21;
  const asked = lines.map((words, i) => t.text(words, { x, y: top + L.ask * 0.85 + i * line, ...bold, fill: INK })).join("");
  const said = `<g transform="translate(${x - 2} ${(y - L.ask * 0.92).toFixed(1)}) scale(${mic.toFixed(2)})" fill="none" stroke="${PEN}" stroke-width="2" stroke-linecap="round"><rect x="8.5" y="2.5" width="7" height="12" rx="3.5" fill="${PEN}"/><path d="M5 11.5a7 7 0 0 0 14 0M12 18.5v3"/></g>${t.text("“₹76,400”", { x: x + 24 * mic + 5, y, size: L.ask, weight: 650, track: -0.01, fill: PEN })}`;
  const small = { size: L.sum, weight: 500, fill: SOFT }, cap = L.sum * 0.7, big = L.big * 0.7, gap = L.sum * 0.55, high = 2 * (cap + gap) + big, from = mid - high / 2;
  const sum = t.text("₹80,000 − ₹3,600 fee", { x: x + 2, y: from + cap, ...small }) + t.text("₹76,400", { x: x - 2, y: from + cap + gap + big, size: L.big, weight: 760, track: -0.035, fill: INK }) + t.text("reaches your bank", { x: x + 2, y: from + high, ...small });
  return `<g class="ask"><g class="rise">${asked}</g><g class="said">${said}</g></g><g class="answer">${sum}</g>`;
}

function agree(t, L, x, y, wide) {
  const words = { size: 28, weight: 650 }, from = x + wide / 2 - (t.width("I agree", words) + 40) / 2, mid = y + L.button / 2;
  const face = (fill, ink, shackle = "") => `<rect x="${x}" y="${y}" width="${wide}" height="${L.button}" rx="12" fill="${fill}"/><g transform="translate(${(from - 4).toFixed(1)} ${mid - 18}) scale(1.4)" fill="${ink}"><path${shackle} d="M8 11V7.5a4 4 0 0 1 8 0V11" fill="none" stroke="${ink}" stroke-width="2.2" stroke-linecap="round"/><rect x="5" y="11" width="14" height="10" rx="2.4"/></g>${t.text("I agree", { x: from + 40, y: mid + 9, ...words, fill: ink })}`;
  return `${face(LOCKED, SOFT)}<g class="open">${face(PEN, "#fff", ' class="shackle"')}</g>`;
}

/** When each marked line is written. A longer line takes longer. */
function swipesOver(marks) {
  const hop = 0.09, writing = T.lift - T.mark - hop * (marks.length - 1), all = marks.reduce((sum, [a, b]) => sum + b - a, 0);
  let next = T.mark;
  return marks.map(([a, b, y]) => { const from = next, to = from + ((b - a) / all) * writing; next = to + hop; return { from, to, a, b, y }; });
}

/** Each shape it takes, and when. It folds into a plane, flies, rolls into a marker, and comes back. */
function posesFor(home, first, last, tall) {
  const way = ([x1, y1], [x2, y2]) => (Math.atan2(x2 - x1, y1 - y2) * 180) / Math.PI, air = { ground: 0 };
  return [
    ["stand", { mood: "idle" }, [[0, T.hear], [T.heard, T.fold], [T.stand, T.cheer]]],
    ["hear", { mood: "listening" }, [[T.hear, T.heard]]],
    ["f1", { ...air, fold: 0.35 }, [[T.fold, T.fold + 0.15], [T.home + 0.17, T.stand]]],
    ["f2", { ...air, fold: 0.62 }, [[T.fold + 0.15, T.fold + 0.3], [T.home, T.home + 0.17]]],
    ["f3", { ...air, fold: 0.85 }, [[T.fold + 0.3, T.off]]],
    ["go", { ...air, fold: 1, heading: way([home[0], home[1] - tall], first) }, [[T.off, T.down]]],
    ["roll", { ...air, fold: 1, roll: 0.55, heading: 214 }, [[T.down, T.down + 0.12], [T.lift, T.lift + 0.12]]],
    ["pen", { ...air, fold: 1, roll: 1, heading: 214 }, [[T.down + 0.12, T.lift]]],
    ["come", { ...air, fold: 1, heading: way(last, home) }, [[T.lift + 0.12, T.home]]],
    ["yay", { mood: "happy" }, [[T.cheer, LOOP]]],
  ];
}

/** Where it is, from the first fold to the last hop. */
function flight([x, y], swipes, tall) {
  const folded = (f) => move(x, y - tall * f), [first, last] = [swipes[0], swipes.at(-1)];
  return frames("fly", [
    [0, move(x, y) + JUMP], [T.fold, folded(0.35) + JUMP], [T.fold + 0.15, folded(0.62) + JUMP], [T.fold + 0.3, folded(0.85) + JUMP],
    [T.off, folded(1) + GLIDE], [T.down, move(first.a, first.y + 6) + STEADY],
    ...swipes.flatMap((s) => [[s.from, move(s.a, s.y + 6) + STEADY], [s.to, move(s.b, s.y + 5) + GLIDE]]),
    [T.lift + 0.12, move(last.b, last.y - 10) + GLIDE], [T.home, folded(0.62) + JUMP], [T.home + 0.17, folded(0.35) + JUMP], [T.stand, move(x, y) + JUMP],
    ...[0, 1, 2].flatMap((i) => [[T.cheer + 0.02 + i * 0.5, move(x, y) + UP], [T.cheer + 0.24 + i * 0.5, move(x, y - 13 + i * 3) + DOWN]]),
    [T.calm, move(x, y)], [LOOP, move(x, y)],
  ]);
}

/** Moves only for people who haven't asked for less motion. Everyone else sees the opened button. */
function moves(L, home, swipes, poses, tall) {
  const lower = `transform:translateY(${(L.ask * 0.85).toFixed(0)}px)`;
  const parts = [
    ...poses.map(([name, , spans]) => [name, "step-end", during(name, spans)]),
    ["fly", "linear", flight(home, swipes, tall)],
    ...swipes.map(({ from, to }, i) => [`m${i}`, "linear", frames(`m${i}`, [[[0, from], "stroke-dashoffset:1;opacity:1" + STEADY], [[to, T.reset], "stroke-dashoffset:0;opacity:1"], [LOOP - 0.05, "stroke-dashoffset:0;opacity:0"], [LOOP, "stroke-dashoffset:1;opacity:0"]])]),
    ["ask", "ease", frames("ask", [[[0, T.answer - 0.3], "opacity:1"], [[T.answer - 0.1, T.reset], "opacity:0"], [LOOP, "opacity:1"]])],
    ["rise", "ease", frames("rise", [[[0, T.say - 0.15], lower], [[T.say + 0.2, T.reset], "transform:none"], [LOOP, lower]])],
    ["said", "ease", frames("said", [[[0, T.say], "opacity:0"], [[T.say + 0.25, T.reset], "opacity:1"], [LOOP, "opacity:0"]])],
    ["answer", "ease-out", frames("answer", [[[0, T.answer - 0.08], "opacity:0;transform:translateY(10px)"], [[T.answer + 0.25, T.reset], "opacity:1;transform:none"], [LOOP, "opacity:0;transform:none"]])],
    ["open", "ease", frames("open", [[[0, T.open], "opacity:0"], [[T.open + 0.25, T.reset], "opacity:1"], [LOOP, "opacity:0"]])],
    ["shackle", "cubic-bezier(.3,1.6,.5,1)", frames("shackle", [[[0, T.open + 0.05], "transform:none"], [[T.open + 0.35, LOOP], OPENED]])],
  ];
  const plays = parts.map(([name, curve]) => `.${name}{animation:${name} ${LOOP}s ${curve} infinite}`).join("");
  return `.ask{opacity:0}.shackle{${OPENED};transform-origin:16px 11px}.fly{${move(...home)}}@media (prefers-reduced-motion:no-preference){${plays}}${parts.map(([, , css]) => css).join("")}`;
}

export function header(theme, shape) {
  const c = THEMES[theme], L = LAYOUTS[shape], t = makeType(), tall = 46 * L.pen;
  const [x, top, wide, high] = L.sheet, left = x + L.pad, room = wide - 2 * L.pad, buttonY = top + high - L.pad - L.button + 4;
  const { rows, marks, end } = agreement(t, L), mid = (end - L.step + 14 + buttonY) / 2, home = [left + 45, mid + 14];
  const swipes = swipesOver(marks), poses = posesFor(home, [marks[0][0], marks[0][2]], [marks.at(-1)[1], marks.at(-1)[2]], tall);
  const [wx, wy, ws] = L.word, [fx, fy, size] = L.foot, name = { size: ws, weight: 720, track: -0.02 };
  const body = [
    `<rect width="${L.w}" height="${L.h}" rx="22" fill="${c.desk}"/>`,
    `<path d="M${wx - 9} ${wy + ws * 0.36}l7-${ws * 1.18}h${t.width("yaani", name) + 14}l-7 ${ws * 1.18}z" fill="${MARKER}"/>${t.text("yaani", { x: wx, y: wy, ...name, fill: INK })}`,
    ...HEAD.map((line, i) => t.text(line, { x: L.head.x, y: L.head.y + i * L.head.step, size: L.head.size, weight: 700, track: -0.045, fill: c.text })),
    t.text("Aloud, in हिन्दी, मराठी, English and 8 more.", { x: fx, y: fy, size, weight: 450, fill: c.quiet }),
    `<rect x="${x}" y="${top}" width="${wide}" height="${high}" rx="12" fill="#fff" stroke="${c.edge}"/>`,
    ...marks.map(([a, b, y], i) => `<path class="m${i}" d="M${a.toFixed(1)} ${(y + 0.8).toFixed(1)}L${b.toFixed(1)} ${(y - 0.8).toFixed(1)}" pathLength="1" stroke-dasharray="1 2" fill="none" stroke="${MARKER}" stroke-width="${L.print * 1.12}"/>`),
    rows, talk(t, L, left + 130, mid, room - 130), agree(t, L, left, buttonY, room),
    `<g class="fly">${poses.map(([pose, how]) => `<g class="${pose}"${pose === "yay" ? "" : ' opacity="0"'}>${character({ size: L.pen, ...how })}</g>`).join("")}</g>`,
  ].join("");
  return picture({ w: L.w, h: L.h, title: "Yaani: the Agree button that opens only when you understand", style: moves(L, home, swipes, poses, tall), defs: t.defs(), body });
}
