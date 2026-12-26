// Our own character as shapes, drawn by the app's own code.
import { drawPen, STAGE } from "../../apps/yaani/embed/paper.js";

/** Records what the character's own code draws on a canvas, as SVG. */
function recorder() {
  const out = [];
  const saved = [];
  let m = [1, 0, 0, 1, 0, 0];
  let steps = [];
  const tenth = (v) => Math.round(v * 10);
  const to = (x, y) => [tenth(m[0] * x + m[2] * y + m[4]), tenth(m[1] * x + m[3] * y + m[5])];
  const by = ([a, b, c, e, f, g]) => { m = [m[0] * a + m[2] * b, m[1] * a + m[3] * b, m[0] * c + m[2] * e, m[1] * c + m[3] * e, m[0] * f + m[2] * g + m[4], m[1] * f + m[3] * g + m[5]]; };
  const scale = () => Math.hypot(m[0], m[1]);
  // Nearby shades of the paper are made the same, so that its faces share one shape.
  const paint = (color) => {
    const [, rgb, alpha = 1] = /^rgba?\((\d+,\d+,\d+)(?:,([\d.e-]+))?\)$/.exec(color) ?? [];
    return rgb ? [`#${rgb.split(",").map((v) => Math.min(255, Math.round(v / 3) * 3).toString(16).padStart(2, "0")).join("")}`, +(+alpha * ctx.globalAlpha).toFixed(2)] : [color, +ctx.globalAlpha.toFixed(2)];
  };
  const add = (kind, color, width) => {
    const [c, alpha] = paint(color);
    if (!steps.length || alpha < 0.02) return;
    const last = out.at(-1);
    if (kind === "stroke" && last?.steps === steps && last.color === c && last.kind === "fill") { last.width = width; return; }
    out.push({ kind, color: c, width, alpha, cap: ctx.lineCap, steps });
  };
  const ctx = {
    globalAlpha: 1, fillStyle: "#000", strokeStyle: "#000", lineWidth: 1, lineCap: "butt", lineJoin: "miter",
    save() { saved.push([m, ctx.globalAlpha]); }, restore() { [m, ctx.globalAlpha] = saved.pop(); },
    setTransform(...next) { m = next; }, translate(x, y) { by([1, 0, 0, 1, x, y]); }, scale(x, y) { by([x, 0, 0, y, 0, 0]); }, rotate(a) { by([Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0]); },
    clearRect() {}, beginPath() { steps = []; }, closePath() { steps.push(["z"]); },
    moveTo(x, y) { steps.push(["m", ...to(x, y)]); }, lineTo(x, y) { steps.push([steps.length ? "l" : "m", ...to(x, y)]); },
    quadraticCurveTo(a, b, x, y) { steps.push(["q", ...to(a, b), ...to(x, y)]); },
    ellipse(x, y, rx, ry) { const [px, py] = to(x, y); steps.push(["o", px, py, tenth(rx * scale()), tenth(ry * scale())]); },
    arc(x, y, radius) { ctx.ellipse(x, y, radius, radius); },
    stroke() { add("stroke", ctx.strokeStyle, +(ctx.lineWidth * scale()).toFixed(1)); }, fill() { add("fill", ctx.fillStyle, 0); },
  };
  /** Short numbers, each measured from the last point. */
  const encode = (all) => {
    let [x, y, sx, sy, d] = [0, 0, 0, 0, ""];
    const nums = (list) => list.map((v) => String(v / 10).replace(/^(-?)0\./, "$1.")).reduce((s, v) => s + (s && !v.startsWith("-") ? " " : "") + v, "");
    for (const [kind, ...p] of all) {
      if (kind === "z") { d += "z"; [x, y] = [sx, sy]; continue; }
      if (kind === "o") { const [cx, cy, rx, ry] = p; d += `M${nums([cx - rx, cy])}a${nums([rx, ry])} 0 1 0 ${nums([2 * rx])} 0a${nums([rx, ry])} 0 1 0 ${nums([-2 * rx])} 0z`; [x, y, sx, sy] = [cx - rx, cy, cx - rx, cy]; continue; }
      const next = p.map((v, i) => v - (i % 2 ? y : x));
      d += (kind === "m" ? (d ? "m" : "M") : kind) + nums(next);
      [x, y] = p.slice(-2);
      if (kind === "m") [sx, sy] = [x, y];
    }
    return d;
  };
  const svg = () => {
    const look = ({ kind, color, width, alpha, cap }) => (kind === "fill" ? ` fill="${color}"${width ? ` stroke="${color}" stroke-width="${width}"` : ""}` : ` fill="none" stroke="${color}" stroke-width="${width}"${cap === "round" ? ' stroke-linecap="round"' : ""}`) + (alpha < 1 ? ` opacity="${alpha}"` : "");
    const joined = [];
    for (const one of out) { const l = look(one); if (joined.at(-1)?.l === l) joined.at(-1).steps.push(...one.steps); else joined.push({ l, steps: [...one.steps] }); }
    return joined.map(({ l, steps: all }) => `<path${l} d="${encode(all)}"/>`).join("");
  };
  return { ctx, svg };
}

const NIB = { color: "#ffe03d", isWide: true };
const STILL = { motion: { swing: 0, stretch: 0, speed: 0 }, calm: true, isWaiting: false };

/** The character at 0,0: its hips when it stands, its nose when it is a plane, its tip when it is a marker. */
export function character({ size, fold = 0, roll = 0, heading = 0, ground = 1, mood = "idle" }) {
  globalThis.devicePixelRatio = 1;
  const { ctx, svg } = recorder();
  const canvas = { width: 0, height: 0, style: {}, getContext: () => ctx };
  drawPen(canvas)({ x: 0, y: 0, size, fold, roll, nib: NIB, ground, heading }, mood, 0, 0, STILL);
  return `<g transform="translate(${-STAGE / 2} ${-STAGE / 2})" stroke-linejoin="round">${svg()}</g>`;
}
