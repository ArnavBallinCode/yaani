// Yaani's pen: a small sheet of paper, the contract itself, on your side. It explains, folds into a paper plane, glides along the exact words to mark them, and floats down beside a short note.
// Used on the website that shows the terms (by v1.js) and inside the widget when the terms are not on screen.
// It only draws on top of the page. It never changes the page's HTML and never takes a click.

import { clamp, coast, curve, drawPen, ease, HIPS, INK, LEG, mix, nextMotion, phase, planeAt, r, setOff, settle, STAGE, steer, STILL, style, TURN } from "./paper.js";

const SVG = "http://www.w3.org/2000/svg";
const YELLOW = "#ffe03d";
const GOOD = "#0b6b46";
/** Folding and flying to the words, and floating back down. */
export const GLIDE = 900;
const MARK = 420;
/** The note appears as soon as the words are marked, and the paper floats down onto it. */
const NOTE = 380;
const PARK = 1050;
/** Lifting the marker from the end of one stroke to the start of the next. */
const LIFT = 170;
/** Its size on the page: 60px tall, about two and a half lines of text. */
const SIZE = 0.86;
/** Smaller as a plane, so it hides less of the page. */
const FLYING_SIZE = 0.95;
/** Space between the words and the note, where the arrow goes. */
const GAP = 30;

/** Finds words inside an element, even when they run across several tags. */
export function findWords(root, words) {
  if (!root || !words) return null;
  const nodes = [];
  let text = "";
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    nodes.push({ node: walker.currentNode, start: text.length });
    text += walker.currentNode.data;
  }
  const start = text.indexOf(words);
  if (start < 0) return null;
  const place = (offset) => {
    const { node, start: from } = nodes.findLast((entry) => entry.start <= offset);
    return [node, offset - from];
  };
  const range = new Range();
  range.setStart(...place(start));
  const [last, offset] = place(start + words.length - 1);
  range.setEnd(last, offset + 1);
  return range;
}

/** One box for each line of text the words cover. */
function linesOf(range) {
  const lines = [];
  for (const { left, right, top, bottom, width } of range.getClientRects()) {
    if (width < 1) continue;
    const same = lines.find((line) => Math.abs(line.top - top) < 6);
    if (same) Object.assign(same, { left: Math.min(same.left, left), right: Math.max(same.right, right) });
    else lines.push({ left, right, top, bottom });
  }
  return lines;
}

const element = (name, attributes, parent) => {
  const node = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  parent?.append(node);
  return node;
};
const set = (node, name, value) => { if (node.getAttribute(name) !== value) node.setAttribute(name, value); };
const SPARKS = 10;
const SPARK_LIFE = 560;
/** Small stars it throws up when it is happy. */
function drawSparks(parent) {
  const sparks = Array.from({ length: SPARKS }, (_, i) => ({
    node: element("path", { d: "M0 -6 Q0.9 -0.9 6 0 Q0.9 0.9 0 6 Q-0.9 0.9 -6 0 Q-0.9 -0.9 0 -6Z", fill: i % 2 ? "#a9b6ff" : "#7f8cf0", stroke: "#fff", "stroke-width": 0.8, opacity: 0 }, parent),
    from: null,
  }));
  let next = 0;
  let lastAt = 0;
  return {
    /** Adds one star, at most every `gap` milliseconds. */
    add(now, gap, from) {
      if (now - lastAt < gap) return;
      lastAt = now;
      sparks[next].from = { ...from, now };
      next = (next + 1) % SPARKS;
    },
    show(now, isShown) {
      for (const [i, { node, from }] of sparks.entries()) {
        const age = from ? (now - from.now) / SPARK_LIFE : 1;
        const isAlive = isShown && age < 1;
        set(node, "opacity", isAlive ? String(r((1 - age) * 10) / 10) : "0");
        if (isAlive) set(node, "transform", `translate(${r(from.x + from.dx * age)} ${r(from.y + from.dy * age + 10 * age * age)}) rotate(${r(age * 120 + i * 20)}) scale(${r((1 - age * 0.7) * from.size * 100) / 100})`);
      }
    },
  };
}

/** A line that looks drawn by hand: slightly bent, and the same every time for the same words. */
const underline = ({ left, right, bottom }) => {
  const width = right - left;
  return `M${r(left - 2)} ${r(bottom + 1)} Q${r(left + width * 0.3)} ${r(bottom + 4.5)} ${r(left + width * 0.55)} ${r(bottom + 1.5)} T${r(right + 3)} ${r(bottom + 0.5)}`;
};
const circle = ({ left, right, top, bottom }) => {
  const [x, y, w, h] = [(left + right) / 2, (top + bottom) / 2, (right - left) / 2 + 9, (bottom - top) / 2 + 5];
  // Starts top right, goes round and overshoots, as a hand does.
  return `M${r(x + w * 0.72)} ${r(y - h * 0.86)} C${r(x - w * 0.2)} ${r(y - h * 1.35)} ${r(x - w * 1.12)} ${r(y - h * 0.9)} ${r(x - w)} ${r(y + h * 0.1)} `
    + `C${r(x - w * 0.95)} ${r(y + h * 1.15)} ${r(x + w * 0.35)} ${r(y + h * 1.25)} ${r(x + w * 0.9)} ${r(y + h * 0.55)} `
    + `C${r(x + w * 1.22)} ${r(y - h * 0.15)} ${r(x + w * 0.8)} ${r(y - h * 1.05)} ${r(x + w * 0.35)} ${r(y - h * 1.12)}`;
};
/** Goes after the words. If the sentence carries on there, a smaller one sits just above their end, off the next word. */
const tickAt = ({ right, top, bottom }, isTight) => isTight
  ? `M${r(right - 3)} ${r(top - 2)} l3.5 4 l7 -9.5`
  : `M${r(right + 8)} ${r(mix(top, bottom, 0.55))} l6 7 l12 -16`;
/** True if more words follow in the same paragraph. */
function isFollowed(range) {
  let block = range.endContainer;
  while (block.parentElement && (block.nodeType !== 1 || getComputedStyle(block).display.startsWith("inline"))) block = block.parentElement;
  const rest = document.createRange();
  rest.selectNodeContents(block);
  rest.setStart(range.endContainer, range.endOffset);
  return /[\p{L}\p{N}]/u.test(rest.toString());
}
const sweep = ({ left, right, top, bottom }) => `M${r(left - 1)} ${r(mix(top, bottom, 0.56))} L${r(right + 1)} ${r(mix(top, bottom, 0.5))}`;

const isCircle = ({ mark }, lines) => mark === "circle" && lines.length === 1;
/** The strokes drawn over the highlight: round the words, under them, or a tick after them. */
function inkOf({ mark, isTight }, lines) {
  if (mark === "tick") return [tickAt(lines.at(-1), isTight)];
  return isCircle({ mark }, lines) ? [circle(lines[0])] : lines.map(underline);
}
/** Time to loop back from the end of one stroke to the start of the next. */
const BACK = 340;
/**
 * When each stroke is drawn, in milliseconds: long lines take longer than short ones, and all of them together take at most `most`.
 * `from` is when the plane leaves the stroke before, and it draws from `start` to `end`.
 */
export function timesOf(lengths, pace, most) {
  const each = lengths.map((length) => clamp(length * pace, 180, most));
  const share = Math.min(1, most / each.reduce((sum, ms) => sum + ms, 0));
  return each.reduce((all, ms) => {
    const from = all.at(-1)?.end ?? 0;
    const start = from + (all.length ? BACK : 0);
    return [...all, { from, start, end: start + ms * share }];
  }, []);
}
/** How much of a stroke is drawn when `done` of the time for all of them has passed. */
const drawn = (times, done, { start, end }) => coast(clamp((done * times.at(-1).end - start) / (end - start), 0, 1));

/**
 * find(words): where the words are now, or null.
 * avoid(): boxes of the lines being explained. The note never goes on top of them.
 * seat(): where it rests, { x, y, size }: the top left of a box 62 wide and 72 tall, times the size.
 * bounds(): the visible part of the document. Nothing is drawn outside it.
 * onlyBelow: whether the note must go under the lines, where room is kept for it.
 * stays: whether it stays on its seat when it has nothing to show.
 * onTap(): the person tapped the character. Without it, it lets every click through.
 * @param {{ find: any, avoid: any, seat: any, bounds: any, stays?: boolean, onlyBelow?: boolean, onTap?: (() => void) | null }} options
 */
export function createPen({ find, avoid, seat, bounds, stays = false, onlyBelow = false, onTap = null }) {
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const layer = "all:initial;position:fixed;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible;";
  // The highlighter's ink darkens what is under it, as real ink does, so the words stay readable.
  const inkLayer = element("svg", { "aria-hidden": "true", style: `${layer}z-index:2147483000;mix-blend-mode:multiply` }, document.body);
  const penLayer = element("svg", { "aria-hidden": "true", style: `${layer}z-index:2147483002` });
  const card = document.createElement("div");
  card.setAttribute("aria-hidden", "true");
  card.style.cssText = "all:initial;position:fixed;left:0;top:0;box-sizing:border-box;min-height:52px;width:max-content;max-width:min(340px,calc(100vw - 16px));display:flex;align-items:center;padding:8px 16px 8px 68px;border:2px solid #15171c;border-radius:14px 16px 13px 17px;background:#fff;color:#15171c;"
    + "font:650 clamp(15px,5.2vw,19px)/1.25 var(--sans, system-ui, 'Noto Sans Devanagari', sans-serif);font-variant-numeric:tabular-nums;pointer-events:none;z-index:2147483001;opacity:0;box-shadow:0 8px 22px -10px rgb(21 23 28 / .5)";
  document.body.append(card, penLayer);
  const arrow = element("path", { fill: "none", stroke: INK, "stroke-width": 2.4, "stroke-linecap": "round", "stroke-linejoin": "round", pathLength: 1, "stroke-dasharray": "1 2" }, penLayer);
  /** Never seen. It only measures strokes, so the tip can follow them exactly. */
  const probe = element("path", { visibility: "hidden", fill: "none" }, penLayer);
  const sparks = drawSparks(penLayer);
  const trail = element("path", { fill: "none", stroke: "#5b6bd6", "stroke-width": 1.6, "stroke-linecap": "round", "stroke-dasharray": "1 6" }, penLayer);
  const stage = document.createElement("canvas");
  stage.setAttribute("aria-hidden", "true");
  stage.style.cssText = `all:initial;position:fixed;left:0;top:0;width:${STAGE}px;height:${STAGE}px;pointer-events:none;opacity:0;z-index:2147483003`;
  document.body.append(stage);
  const show = drawPen(stage);
  /** Never seen. It takes the taps, so only the character does and not the square it is drawn in. */
  const body = element("rect", { fill: "transparent", rx: 10 }, penLayer);
  if (onTap) {
    body.addEventListener("click", onTap);
    style(body, "cursor", "pointer");
  }

  let marks = [];
  let ticks = [];
  let now = null;
  let away = false;
  let hidden = false;
  let mood = "idle";
  let level = 0;
  let choice = 0;
  let frame = 0;
  let last = null;
  let leftAt = 0;
  let leftFrom = null;
  let motion = STILL;
  let shownAt = 0;
  let heading = 0;
  let flown = [];

  const wake = () => { frame ||= requestAnimationFrame(tick); };

  function addMark(point) {
    const group = element("g", {}, inkLayer);
    return { ...point, group, strokes: [], sweepDone: 0, markDone: 0 };
  }

  /** The place `done` of the way along a stroke. */
  function pointOn(d, done) {
    set(probe, "d", d);
    const { x, y } = probe.getPointAtLength(probe.getTotalLength() * done);
    return { x, y };
  }
  /** From the end of one stroke to the start of the next: up, over and back in a loop, as a paper plane goes. */
  function loop(from, to, t) {
    const far = Math.hypot(to.x - from.x, to.y - from.y);
    const wide = clamp(far * 0.3, 8, 44);
    return curve(from, { x: from.x + wide, y: from.y - wide * 1.1 }, { x: to.x - wide, y: to.y - wide * 1.1 }, to, coast(t));
  }
  /** Where the tip is while it draws these strokes one after another. */
  function tipOn(strokes, times, done) {
    const spent = done * times.at(-1).end;
    const i = Math.max(0, times.findLastIndex(({ from }) => spent >= from));
    const { from, start } = times[i];
    if (spent < start) return loop(pointOn(strokes[i - 1], 1), pointOn(strokes[i], 0), (spent - from) / (start - from));
    return pointOn(strokes[i], drawn(times, done, times[i]));
  }
  const widths = (lines) => lines.map(({ left, right }) => right - left);
  /** The time for the highlight on these lines. A line under them is drawn in the same pass, and a circle or a tick after it. */
  const sweepTimes = (lines) => timesOf(widths(lines), 2.2, 1500);
  const inkTimes = timesOf([MARK], 1, MARK);

  function drawMark(mark, lines) {
    const { group, strokes } = mark;
    const isTick = mark.mark === "tick";
    const sweeping = sweepTimes(lines);
    const isOnePass = !isTick && !isCircle(mark, lines);
    const wanted = isTick
      ? [[inkOf(mark, lines)[0], GOOD, mark.isTight ? 3.2 : 4.5, drawn(inkTimes, mark.markDone, inkTimes[0])]]
      : [
        ...lines.map((line, i) => [sweep(line), YELLOW, r((line.bottom - line.top) * 0.86), drawn(sweeping, mark.sweepDone, sweeping[i])]),
        ...inkOf(mark, lines).map((d, i) => [d, INK, 2.4, isOnePass ? drawn(sweeping, mark.sweepDone, sweeping[i]) : drawn(inkTimes, mark.markDone, inkTimes[0])]),
      ];
    while (strokes.length < wanted.length) strokes.push(element("path", { fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round", pathLength: 1 }, group));
    while (strokes.length > wanted.length) strokes.pop().remove();
    wanted.forEach(([d, color, width, done], i) => {
      const stroke = strokes[i];
      set(stroke, "d", d);
      set(stroke, "stroke", color);
      set(stroke, "stroke-width", String(width));
      if (color === YELLOW) set(stroke, "stroke-linecap", "butt");
      // pathLength 1 with a gap of 2 hides the part that is not drawn yet.
      set(stroke, "stroke-dasharray", `${r(done * 100) / 100} 2`);
      style(stroke, "visibility", done > 0 ? "visible" : "hidden");
    });
  }

  /** Puts the note near the words, inside the visible document, and never on a line being explained. */
  function placeCard(lines) {
    const [w, h] = [card.offsetWidth, card.offsetHeight];
    const area = bounds();
    const box = { left: Math.min(...lines.map((l) => l.left)), right: Math.max(...lines.map((l) => l.right)), top: lines[0].top, bottom: lines.at(-1).bottom };
    const busy = [...avoid(), ...lines];
    const x = clamp((box.left + box.right) / 2 - w * 0.35, area.left + 4, area.right - w - 4);
    const options = [
      box.bottom + GAP, ...(onlyBelow ? [] : [box.top - h - GAP]), Math.max(...busy.map((b) => b.bottom)) + GAP,
      ...(onlyBelow ? [] : [Math.min(...busy.map((b) => b.top)) - h - GAP]), Math.max(...busy.map((b) => b.bottom)) + 12,
    ];
    // The pen stands a little taller than its note.
    const fits = (y) => y - 12 >= area.top && y + h <= area.bottom && !busy.some((b) => b.left < x + w && b.right > x && b.top < y + h && b.bottom > y - 10);
    if (!fits(options[choice])) choice = Math.max(0, options.findIndex(fits));
    const y = fits(options[choice]) ? options[choice] : clamp(Math.max(...busy.map((b) => b.bottom)) + 12, area.top, area.bottom - h);
    return { x, y, w, h, below: y > box.top, box };
  }

  function drawArrow({ x, y, w, h, below, box }, done) {
    const to = { x: clamp((box.left + box.right) / 2, x + 30, x + w + 60), y: below ? box.bottom + 7 : box.top - 7 };
    to.x = clamp(to.x, box.left + 6, box.right - 6);
    const from = { x: clamp(to.x + 34, x + 76, x + w - 16), y: below ? y - 3 : y + h + 3 };
    const way = below ? 1 : -1;
    const bend = { x: from.x + 4, y: to.y + way * 6 };
    const angle = Math.atan2(to.y - bend.y, to.x - bend.x);
    const wing = (turn) => `L${r(to.x - 9 * Math.cos(angle + turn))} ${r(to.y - 9 * Math.sin(angle + turn))}`;
    set(arrow, "d", `M${r(from.x)} ${r(from.y)} Q${r(bend.x)} ${r(bend.y)} ${r(to.x)} ${r(to.y)} ${wing(0.55)} M${r(to.x)} ${r(to.y)} ${wing(-0.55)}`);
    set(arrow, "stroke-dasharray", `${done} 2`);
  }

  /** Where its hips are when it stands in a place. */
  const standAt = ({ x, y, size }) => ({ x: x + HIPS.x * size, y: y + HIPS.y * size, size });
  const part0 = (spent, ms) => (calm.matches ? 1 : clamp(spent / ms, 0, 1));
  /** Swoops away, opens, and rocks down like a falling sheet until it stands at `to`. */
  function land(from, to, t) {
    const far = Math.hypot(to.x - from.x, to.y - from.y);
    // A few steps away it only hops.
    if (from.fold < 0.5 && far < 50) return { ...to, x: mix(from.x, to.x, ease(t)), y: mix(from.y, to.y, ease(t)) - Math.sin(t * Math.PI) * 12, size: mix(from.size, to.size, ease(t)), fold: 0, ground: t === 1 ? 1 : 0 };
    const path = curve(from, { x: from.x + 62, y: from.y - 34 }, { x: to.x + 10, y: to.y - 74 }, to, settle(t));
    const loose = Math.sin(clamp((t - 0.4) / 0.6, 0, 1) * Math.PI);
    return { x: path.x + Math.sin(t * 13) * 13 * loose, y: path.y, size: mix(from.size, to.size, ease(t)), fold: planeAt("land", t, from.fold), ground: phase(t, 0.94, 1), flutter: loose, rock: Math.cos(t * 13) * 20 * loose };
  }

  function tick(time) {
    frame = 0;
    const area = bounds();
    set(inkLayer, "visibility", hidden ? "hidden" : "visible");
    style(inkLayer, "clipPath", `inset(${r(Math.max(0, area.top))}px ${r(Math.max(0, innerWidth - area.right))}px ${r(Math.max(0, innerHeight - area.bottom))}px ${r(Math.max(0, area.left))}px)`);

    let at = null;
    let cardShown = 0;
    if (now) {
      const lines = linesOf(now.range);
      const speed = calm.matches ? 0 : 1;
      const spent = time - now.start;
      const isTick = now.mark === "tick";
      const sweeping = sweepTimes(lines);
      const isOnePass = !isTick && !isCircle(now, lines);
      const SWEEP = isTick || !lines.length ? 0 : sweeping.at(-1).end;
      const INKING = isOnePass ? 0 : MARK;
      const part = (from, ms) => (speed ? clamp((spent - from) / ms, 0, 1) : 1);
      const inView = lines.length > 0 && lines[0].top > area.top - 4 && lines.at(-1).bottom < area.bottom + 4;
      if (lines.length > 0) {
        now.sweepDone = isTick ? 1 : part(GLIDE, SWEEP);
        const lift = isTick || isOnePass ? 0 : LIFT;
        const inkAt = GLIDE + SWEEP + lift;
        now.markDone = INKING ? part(inkAt, INKING) : now.sweepDone;
        const parked = part(inkAt + INKING, PARK);
        const end = lines.at(-1);
        const glide = part(0, GLIDE);
        // Along the words while highlighting, then along the ink itself.
        const [sweeps, ink] = [lines.map(sweep), inkOf(now, lines)];
        const lifted = lift ? part(GLIDE + SWEEP, lift) : 1;
        let tip = isOnePass ? tipOn(sweeps, sweeping, now.sweepDone) : tipOn(ink, inkTimes, now.markDone);
        if (lifted < 1) tip = now.sweepDone < 1 ? tipOn(sweeps, sweeping, now.sweepDone) : loop(pointOn(sweeps.at(-1), 1), tip, lifted);
        const start = now.from;
        at = { ...tip, size: FLYING_SIZE, fold: 1, opacity: 1, ground: 0 };
        if (glide < 1) {
          const path = curve(start, { x: start.x + 6, y: start.y - 64 }, { x: tip.x - 84, y: tip.y - 30 }, tip, setOff(glide));
          at = { ...at, ...path, size: mix(start.size, FLYING_SIZE, ease(glide)), fold: planeAt("off", glide, start.fold), ground: start.ground * (1 - phase(glide, 0, 0.2)) };
        }
        if (!isTick && now.note) {
          const spot = placeCard(lines);
          cardShown = ease(part(inkAt + INKING, NOTE));
          style(card, "transform", `translate(${r(spot.x)}px, ${r(spot.y + (1 - cardShown) * 8)}px)`);
          drawArrow(spot, ease(part(inkAt + INKING + NOTE * 0.6, NOTE)));
          if (parked > 0) at = { ...at, ...land(at, { x: spot.x + 36, y: spot.y + spot.h - 6 - LEG * SIZE, size: SIZE }, parked) };
        }
        // After a tick it lands beside the words, off the ones that follow.
        if (isTick && parked > 0) at = { ...at, ...land(at, { x: Math.min(end.right + 30, innerWidth - 24), y: end.bottom + 34, size: SIZE * 0.8 }, parked) };
        // Scrolled away by the person: do not float over some other line.
        if (!inView && spent >= GLIDE && !(isTick && spent < 1200)) {
          at.opacity = 0;
          cardShown = 0;
        }
        now.busy = parked < 1;
      }
    } else {
      const place = seat();
      if (place) {
        const back = leftFrom ? part0(time - leftAt, PARK) : 1;
        const home = standAt(place);
        at = { ...(leftFrom ? land(leftFrom, home, back) : { ...home, fold: 0, ground: 1 }), opacity: stays ? 1 : 1 - phase(back, 0.4, 0.9) };
        if (back === 1) leftFrom = null;
      }
    }

    for (const mark of [...marks, ...ticks]) {
      const lines = linesOf(mark.range);
      style(mark.group, "display", lines.length ? "inline" : "none");
      if (lines.length) drawMark(mark, lines);
    }
    const visible = at && !hidden && !away && at.opacity > 0.01;
    style(stage, "opacity", visible ? String(r(at.opacity * 100) / 100) : "0");
    // Seen or not, a click must never land on a character that is not there.
    style(body, "pointerEvents", onTap && visible ? "auto" : "none");
    style(card, "opacity", hidden || away ? "0" : String(r(cardShown * 100) / 100));
    style(arrow, "opacity", hidden || away || cardShown < 1 ? "0" : "1");
    if (at) {
      // Only its own flights count. Scrolling the page must not throw it about.
      const flies = !calm.matches && last !== null && (now ? now.busy : leftFrom !== null);
      const ms = Math.max(1, time - shownAt);
      motion = calm.matches ? STILL : nextMotion(motion, flies ? { vx: (at.x - last.x) / ms, vy: (at.y - last.y) / ms } : { vx: 0, vy: 0 }, ms);
      shownAt = time;
      // The nose follows the way it really goes, dipped a little so that the plane stays above the words.
      const [dx, dy] = last ? [at.x - last.x, at.y - last.y] : [0, 0];
      if (calm.matches) heading = 0;
      else if (at.fold < 0.45) heading = steer(heading, at.rock ?? 0, ms);
      else if (Math.hypot(dx, dy) / ms > 0.03) {
        const to = Math.atan2(dx, -dy) / TURN;
        heading = steer(heading, to + 16 * Math.sin(to * TURN), ms);
      }
      const isGliding = visible && !calm.matches && at.fold > 0.6 && (!now || time - now.start < GLIDE || cardShown > 0);
      flown = [...flown, ...(isGliding ? [{ x: at.x, y: at.y, time }] : [])].filter((point) => time - point.time < 420);
      const spread = Math.sin(time * 7.3);
      if (visible && !now && mood === "happy" && !calm.matches) sparks.add(time, 150, { x: at.x + spread * 20, y: at.y - 30 * at.size, dx: spread * 26, dy: -16, size: 0.7 });
      const [wide, tall] = at.fold > 0.5 ? [44, 44] : [54 * at.size, 70 * at.size];
      for (const [name, value] of [["x", at.x - wide / 2], ["y", at.y - (at.fold > 0.5 ? tall / 2 : HIPS.y * at.size)], ["width", wide], ["height", tall]]) set(body, name, String(r(value)));
      last = at;
      const face = now ? (now.busy ? "pointing" : mood === "idle" || mood === "talking" ? (Math.floor(time / 1600) % 3 === 0 ? "pointing" : mood) : mood) : mood;
      show({ ...at, heading }, face, level, time, { motion, calm: calm.matches, isWaiting: !now && !leftFrom });
    }
    set(trail, "d", flown.length > 2 ? `M${flown.map(({ x, y }) => `${r(x)} ${r(y)}`).join("L")}` : "");
    style(trail, "opacity", hidden || away ? "0" : "0.55");
    sparks.show(time, !hidden && !away);
    // Ink has to follow the page as it scrolls, so it keeps going while there is anything to see.
    if (!hidden && (visible || marks.length || ticks.length)) wake();
  }

  const position = () => {
    const place = seat();
    return last ?? { ...standAt(place ?? { x: 0, y: 0, size: 1 }), fold: 0, ground: 1 };
  };
  const drop = (list) => list.forEach(({ group }) => group.remove());

  function visit(point) {
    const range = find(point.words);
    if (!range) return false;
    const from = position();
    if (now) now.sweepDone = now.markDone = 1;
    choice = 0;
    now = addMark({ ...point, range, from, isTight: point.mark === "tick" && isFollowed(range), start: performance.now(), busy: true });
    card.textContent = point.note;
    // A sum on two lines is hard to read.
    style(card, "whiteSpace", point.note.includes("=") ? "nowrap" : "normal");
    if (point.lang) card.lang = point.lang;
    wake();
    return true;
  }

  const pen = {
    /** Goes to the words, highlights them, marks them and writes the note. False if the words are not here. */
    point(point) {
      if (!visit(point)) return false;
      marks.push(now);
      return true;
    },
    /** Goes back to its seat, or fades away if it has none here. The ink stays. */
    rest() {
      if (!now) return;
      now.sweepDone = now.markDone = 1;
      leftFrom = last;
      leftAt = performance.now();
      now = null;
      wake();
    },
    /** Wipes the marks for the last step. Ticks stay. */
    clear() {
      pen.rest();
      drop(marks);
      marks = [];
      wake();
    },
    /** The lines the person has understood. A new one is ticked in front of them. */
    ticks(quotes) {
      const kept = ticks.filter(({ words }) => quotes.includes(words));
      drop(ticks.filter((entry) => !kept.includes(entry)));
      ticks = kept;
      for (const words of quotes) {
        if (kept.some((entry) => entry.words === words) || !visit({ words, mark: "tick", note: "" })) continue;
        ticks.push(now);
      }
      wake();
    },
    face(next, loudness) {
      mood = next;
      level = loudness;
      wake();
    },
    /** Hands over to the other pen: this one is drawing on the page, or that one is. */
    away(value) {
      if (away !== value) last = null;
      away = value;
      wake();
    },
    hide(value) {
      hidden = value;
      for (const node of [card, stage, arrow, trail]) style(node, "opacity", "0");
      style(body, "pointerEvents", "none");
      sparks.show(0, false);
      wake();
    },
    remove() {
      cancelAnimationFrame(frame);
      frame = -1;
      for (const node of [inkLayer, penLayer, stage, card]) node.remove();
    },
  };
  wake();
  return pen;
}
