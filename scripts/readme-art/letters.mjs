// Our own font as shapes, so the README's pictures look the same on every computer.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const MEDIA = `${ROOT}apps/yaani/.next/static/media/`;
if (!existsSync(MEDIA)) throw new Error("Run npm run build first. The letters come from the built site.");
const kit = createRequire(`${ROOT}package.json`)("next/dist/compiled/@next/font/dist/fontkit/index.js");
const open = kit.default ?? kit;

const files = readdirSync(MEDIA).filter((f) => f.endsWith(".woff2")).map((f) => readFileSync(MEDIA + f));
const covers = (font, char) => font.hasGlyphForCodePoint(char.codePointAt(0));
const anek = files.map((data) => ({ data, font: open(data) })).filter(({ font }) => /^Anek/.test(font.fullName));
const pick = (name, char) => anek.find(({ font }) => font.fullName.startsWith(name) && covers(font, char)).data;
/** The same order as the site: Latin first, then the file with ₹, then Devanagari. */
const SOURCES = [pick("Anek Latin", "a"), pick("Anek Latin", "₹"), pick("Anek Devanagari", "य")];

const spot = (x, y) => ({ x, y, onCurve: true, endContour: true, copy: () => spot(x, y) });
const patched = new WeakSet();
/** The font at one weight. The tool can't change the weight of a compressed font, so its shapes are changed here. */
function at(data, weight) {
  const [font, other] = [open(data), open(data)];
  other.variationCoords = [weight];
  const weigh = other._variationProcessor;
  let isOn = false;
  Object.defineProperty(font, "_variationProcessor", { get: () => (isOn ? weigh : null) });
  const proto = Object.getPrototypeOf(font.getGlyph(1));
  font.weigh = (glyph, shape) => {
    if (!shape || !isOn) return shape;
    const parts = shape.components;
    const points = parts ? parts.map((p) => spot(p.dx, p.dy)) : (shape.points ?? []).map((p) => p.copy());
    weigh.transformPoints(glyph.id, [...points, spot(0, 0), spot(0, 0), spot(0, 0), spot(0, 0)]);
    return Object.assign(Object.create(Object.getPrototypeOf(shape)), shape, parts ? { components: parts.map((p, i) => Object.assign(Object.create(Object.getPrototypeOf(p)), p, { dx: points[i].x, dy: points[i].y })) } : { points });
  };
  if (!patched.has(proto)) {
    patched.add(proto);
    const plain = proto._decode;
    proto._decode = function () { const shape = plain.call(this); return this._font.weigh ? this._font.weigh(this, shape) : shape; };
  }
  isOn = true;
  return font;
}
const weights = new Map();
const fontsAt = (weight) => weights.get(weight) ?? weights.set(weight, SOURCES.map((data) => at(data, weight))).get(weight);

const LETTER = { moveTo: "M", lineTo: "L", quadraticCurveTo: "Q", bezierCurveTo: "C", closePath: "Z" };
const shapeOf = (glyph) => glyph.path.commands.map(({ command, args }) => LETTER[command] + args.map((n) => Math.round(n)).join(" ")).join("");

/** One picture's letters. Each shape is stored once and used many times. */
export function makeType() {
  const shapes = new Map();
  const runs = (raw, weight) => {
    const words = raw.replaceAll("\u00a0", " ");
    const fonts = fontsAt(weight);
    const out = [];
    for (const char of words) {
      const i = char === " " && out.length ? out.at(-1).i : fonts.findIndex((f) => covers(f, char));
      if (i < 0) throw new Error(`No letter for ${char}`);
      if (out.at(-1)?.i === i) out.at(-1).words += char; else out.push({ i, words: char });
    }
    return out.map(({ i, words: part }) => ({ i, font: fonts[i], line: fonts[i].layout(part) }));
  };
  /** Letters from left to right in font units, with `track` as a share of the size between them. */
  const set = (words, weight, track) => {
    let pen = 0;
    const letters = [];
    for (const { i, font, line } of runs(words, weight)) line.glyphs.forEach((glyph, n) => {
      const { xAdvance, xOffset, yOffset } = line.positions[n];
      const d = glyph.path.commands.length ? shapeOf(glyph) : "";
      if (d) {
        const key = `${i}.${weight}.${glyph.id}`;
        if (!shapes.has(key)) shapes.set(key, { id: `g${shapes.size.toString(36)}`, d });
        letters.push([shapes.get(key).id, Math.round(pen + xOffset), Math.round(yOffset)]);
      }
      pen += xAdvance + track * font.unitsPerEm;
    });
    return { letters, wide: pen / 2000 };
  };
  const width = (words, { size, weight = 400, track = 0 }) => set(words, weight, track).wide * size;
  const text = (words, { x, y, size, weight = 400, track = 0, fill, anchor = "start", cls }) => {
    const { letters, wide } = set(words, weight, track);
    const from = x - (anchor === "middle" ? (wide * size) / 2 : anchor === "end" ? wide * size : 0);
    const s = +(size / 2000).toFixed(5);
    return `<g${cls ? ` class="${cls}"` : ""}${fill ? ` fill="${fill}"` : ""} transform="translate(${+from.toFixed(1)} ${+y.toFixed(1)}) scale(${s} -${s})">${letters.map(([id, at, up]) => `<use href="#${id}"${at ? ` x="${at}"` : ""}${up ? ` y="${up}"` : ""}/>`).join("")}</g>`;
  };
  /** Words broken into lines that fit, each with where it starts. */
  const wrap = (words, style, room) => words.split(" ").reduce((lines, word) => {
    const last = lines.at(-1);
    const longer = last ? `${last} ${word}` : word;
    if (last !== undefined && width(longer, style) <= room) return [...lines.slice(0, -1), longer];
    return [...lines, word];
  }, []);
  const defs = () => [...shapes.values()].map(({ id, d }) => `<path id="${id}" d="${d}"/>`).join("");
  return { text, width, wrap, defs };
}
