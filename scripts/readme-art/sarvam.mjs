// The README's picture of the Sarvam products, as a page someone has gone through with a marker, and its two buttons.
import { character } from "./character.mjs";
import { makeType } from "./letters.mjs";
import { INK, MARKER, PEN, picture, THEMES } from "./look.mjs";

// [Product] is marked. When the voice call is open to everyone, take out ", in testing now" and draw the pictures again.
const ROWS = [
  ["When you answer", "[Bulbul] asks the question aloud. [Saaras] writes down what you say. [Sarvam Prism] judges whether your own words show that you understood."],
  ["When you bring the paper", "[Document AI] reads the photo. [Sarvam 105B] finds the lines that cost you money. [Dictate] tidies what the seller promised, and [Token Factory] asks a second reader. [Mayura] and [Sarvam Translate] put summaries into 11 more languages."],
  ["When you practise", "[Voice Agents] plays a pushy loan agent, in testing now. [Cowork] drafted four typed offers. [Content Studio] dubbed our guide into Hindi."],
];
const LAST = "Yaani’s code checks every number.";
/** The whole picture in words, for its alt text. */
export const WORDS = `${ROWS.map(([when, words]) => `${when}: ${words.replace(/[[\]]/g, "")}`).join(" ")} ${LAST}`;

const LAYOUTS = {
  wide: { w: 1280, pad: 56, label: 25, side: 326, size: 32, step: 49, gap: 34, last: 54, pen: 1.85 },
  phone: { w: 640, pad: 32, label: 26, side: 0, size: 32, step: 48, gap: 32, last: 52, pen: 1.8 },
};

/** Words that fit the width, with each product marked. Returns where its last line sits. */
function sentence(t, L, words, x0, first, color) {
  const plain = { size: L.size, weight: 430 }, strong = { size: L.size, weight: 640 };
  const space = t.width("a b", plain) - t.width("ab", plain), end = L.w - L.pad, out = [];
  let x = x0, y = first;
  // A product keeps the full stop or comma that follows it on its line.
  for (const part of words.match(/\[[^\]]+\][.,]?|[^\s[]+/g)) {
    const [, name, after = ""] = /^\[([^\]]+)\](.?)$/.exec(part) ?? [];
    const wide = name ? t.width(name, strong) + 5 + t.width(after, plain) : t.width(part, plain);
    if (name && x > x0) x += 4;
    if (x > x0 && x + wide > end) [x, y] = [x0, y + L.step];
    if (name) {
      const right = x + t.width(name, strong) + 5, mid = y - L.size * 0.31;
      out.push(`<path d="M${(x - 5).toFixed(1)} ${(mid + 1).toFixed(1)}L${right.toFixed(1)} ${(mid - 1).toFixed(1)}" stroke="${MARKER}" stroke-width="${(L.size * 1.14).toFixed(1)}"/>`, t.text(name, { x, y, ...strong, fill: INK }), after && t.text(after, { x: right, y, ...plain, fill: color }));
    } else out.push(t.text(part, { x, y, ...plain, fill: color }));
    x += wide + space + (name && !after ? 1 : 0);
  }
  return { svg: out.join(""), y };
}

/** The last line, on a white sheet with the character. */
function promise(t, L, y) {
  const inset = Math.max(18, L.pad - 28), left = Math.max(inset + 24, L.pad + 6), right = L.w - left - 34 * L.pen;
  const big = { size: L.last, weight: 700, track: -0.035 }, line = L.last * 1.04;
  const lines = t.wrap(LAST, big, right - left - 34 * L.pen - 10), high = Math.max(74 * L.pen, lines.length * line) + 36, mid = y + high / 2;
  const svg = `<rect x="${inset}" y="${y.toFixed(1)}" width="${L.w - 2 * inset}" height="${high.toFixed(1)}" rx="12" fill="#fff"/>${lines.map((words, i) => t.text(words, { x: left - 2, y: mid + (i - (lines.length - 1) / 2) * line + L.last * 0.34, ...big, fill: INK })).join("")}<g transform="translate(${right} ${(mid + 14 * L.pen).toFixed(1)})">${character({ size: L.pen, mood: "pointing" })}</g>`;
  return { svg, end: y + high + inset };
}

export function sarvam(theme, shape) {
  const c = THEMES[theme], L = LAYOUTS[shape], t = makeType(), when = { size: L.label, weight: 650, fill: c.quiet }, out = [];
  let y = L.pad - 6;
  for (const [label, words] of ROWS) {
    if (out.length) { out.push(`<path d="M${L.pad} ${y}H${L.w - L.pad}" stroke="${c.rule}" stroke-width="1.5"/>`); y += L.gap; }
    // Beside the words where there is room, and above them on a phone.
    out.push(t.text(label, { x: L.pad, y: y + (L.side ? L.size * 0.92 : L.label * 0.8), ...when }));
    if (!L.side) y += L.label * 1.2 + 10;
    const said = sentence(t, L, words, L.pad + L.side, y + L.size * 0.92, c.text);
    out.push(said.svg);
    y = said.y + L.step * 0.35 + L.gap * 0.8;
  }
  const { svg, end } = promise(t, L, y), h = Math.round(end);
  return picture({ w: L.w, h, title: WORDS, defs: t.defs(), body: `<rect width="${L.w}" height="${h}" rx="22" fill="${c.desk}"/>${out.join("")}${svg}` });
}

/** The main one is filled. The other is white with an edge, so it shows on a light or a dark page. */
export function button(label, isMain) {
  const t = makeType(), style = { size: 21, weight: 650, track: -0.005 }, w = Math.round(t.width(label, style) + 48), h = 50;
  const words = t.text(label, { x: 24, y: 32, ...style, fill: isMain ? "#fff" : PEN });
  return picture({ w, h, title: label, defs: t.defs(), body: `<rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="10" fill="${isMain ? PEN : "#fff"}" stroke="${PEN}" stroke-width="2"/>${words}` });
}
