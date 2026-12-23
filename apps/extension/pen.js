// Made from apps/yaani/embed/pen.js by scripts/extension-pen.mjs. Change that file, not this one.
globalThis.yaaniPen ??= (() => {
// Yaani's pen: a highlighter with a face that walks through the terms, marks the exact words and writes a short note.
// Used on the website that shows the terms (by v1.js) and inside the widget when the terms are not on screen.
// It only draws on top of the page. It never changes the page's HTML and never takes a click.

const SVG = "http://www.w3.org/2000/svg";
const INK = "#15171c";
const YELLOW = "#ffe03d";
const GOOD = "#0b6b46";
const GLIDE = 460;
const MARK = 420;
const PARK = 380;
const TILT = -30;
/** Space between the words and the note, where the arrow goes. */
const GAP = 30;

const clamp = (value, low, high) => Math.max(low, Math.min(Math.max(low, high), value));
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const mix = (a, b, t) => a + (b - a) * t;

/** Finds words inside an element, even when they run across several tags. */
function findWords(root, words) {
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
const style = (node, name, value) => { if (node.style[name] !== value) node.style[name] = value; };
const r = (value) => Math.round(value * 10) / 10;

/** The pen, drawn with its tip at 0,0 and its body hanging below. */
function drawPen(parent) {
  const pen = element("g", {}, parent);
  element("path", { d: "M-5 15 L-4.5 3.5 L5 0 L5 15Z", fill: YELLOW, stroke: INK, "stroke-width": 2, "stroke-linejoin": "round" }, pen);
  element("path", { d: "M-6 13.5 H6 L10 23 H-10Z", fill: INK, stroke: INK, "stroke-width": 2, "stroke-linejoin": "round" }, pen);
  element("rect", { x: -12, y: 21, width: 24, height: 47, rx: 9, fill: YELLOW, stroke: INK, "stroke-width": 2.2 }, pen);
  element("path", { d: "M-11 58 H11 V59 A8 8 0 0 1 3 67 H-3 A8 8 0 0 1 -11 59Z", fill: INK }, pen);
  const face = element("g", {}, pen);
  const open = element("g", {}, face);
  const pupils = [-5, 5].map((x) => {
    element("circle", { cx: x, cy: 36, r: 4.6, fill: "#fff", stroke: INK, "stroke-width": 1.4 }, open);
    return { x, node: element("circle", { cx: x, cy: 36, r: 2.4, fill: INK }, open) };
  });
  const line = { fill: "none", stroke: INK, "stroke-width": 2, "stroke-linecap": "round" };
  const shut = element("path", { d: "M-8.5 36.5 Q-5 39 -1.5 36.5 M1.5 36.5 Q5 39 8.5 36.5", ...line }, face);
  const glad = element("path", { d: "M-8.5 38 Q-5 32 -1.5 38 M1.5 38 Q5 32 8.5 38", ...line }, face);
  const smile = element("path", { d: "", ...line }, face);
  const mouth = element("ellipse", { cx: 0, cy: 49, rx: 4, ry: 1, fill: INK }, face);

  return (x, y, turn, size, mood, level, now) => {
    set(pen, "transform", `translate(${r(x)} ${r(y)}) rotate(${r(turn)}) scale(${size})`);
    const blink = now % 3700 < 130;
    const happy = mood === "happy";
    style(glad, "display", happy ? "inline" : "none");
    style(shut, "display", !happy && blink ? "inline" : "none");
    style(open, "display", happy || blink ? "none" : "inline");
    // Looks up at the words while marking them, and at the person the rest of the time.
    const [dx, dy] = mood === "pointing" ? [-0.6, -2] : mood === "thinking" ? [1.6, -1.6] : [0, 0.3];
    for (const { x: eye, node } of pupils) {
      set(node, "cx", String(eye + dx));
      set(node, "cy", String(36 + dy));
      set(node, "r", mood === "listening" ? "3" : "2.4");
    }
    const talking = level > 0.08 && mood !== "listening";
    style(mouth, "display", talking || mood === "listening" ? "inline" : "none");
    style(smile, "display", talking || mood === "listening" ? "none" : "inline");
    set(mouth, "rx", mood === "listening" ? "2" : String(r(3.4 + level * 1.4)));
    set(mouth, "ry", mood === "listening" ? "2" : String(r(0.8 + level * 4)));
    set(smile, "d", happy ? "M-5 46.5 Q0 54 5 46.5" : "M-3.6 48.5 Q0 51 3.6 48.5");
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

/**
 * find(words): where the words are now, or null.
 * avoid(): boxes of the lines being explained. The note never goes on top of them.
 * seat(): where the pen rests, { x, y, size }.
 * bounds(): the visible part of the document. Nothing is drawn outside it.
 * onlyBelow: whether the note must go under the lines, where room is kept for it.
 * stays: whether it stays on its seat when it has nothing to show.
 */
function createPen({ find, avoid, seat, bounds, stays = false, onlyBelow = false }) {
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const layer = "all:initial;position:fixed;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible;";
  // The highlighter's ink darkens what is under it, as real ink does, so the words stay readable.
  const inkLayer = element("svg", { "aria-hidden": "true", style: `${layer}z-index:2147483000;mix-blend-mode:multiply` }, document.body);
  const penLayer = element("svg", { "aria-hidden": "true", style: `${layer}z-index:2147483002` });
  const card = document.createElement("div");
  card.setAttribute("aria-hidden", "true");
  card.style.cssText = "all:initial;position:fixed;left:0;top:0;box-sizing:border-box;min-height:52px;width:max-content;max-width:min(340px,calc(100vw - 16px));display:flex;align-items:center;padding:8px 16px 8px 50px;border:2px solid #15171c;border-radius:14px 16px 13px 17px;background:#fff;color:#15171c;"
    + "font:650 19px/1.25 var(--sans, system-ui, 'Noto Sans Devanagari', sans-serif);font-variant-numeric:tabular-nums;pointer-events:none;z-index:2147483001;opacity:0;box-shadow:0 8px 22px -10px rgb(21 23 28 / .5)";
  document.body.append(card, penLayer);
  const arrow = element("path", { fill: "none", stroke: INK, "stroke-width": 2.4, "stroke-linecap": "round", "stroke-linejoin": "round", pathLength: 1, "stroke-dasharray": "1 2" }, penLayer);
  const body = element("g", {}, penLayer);
  const show = drawPen(body);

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

  const wake = () => { frame ||= requestAnimationFrame(tick); };

  function addMark(point) {
    const group = element("g", {}, inkLayer);
    return { ...point, group, strokes: [], sweepDone: 0, markDone: 0 };
  }

  function drawMark(mark, lines) {
    const { group, strokes } = mark;
    const isTick = mark.mark === "tick";
    const box = lines.at(-1);
    const wanted = isTick
      ? [[tickAt(box, mark.isTight), GOOD, mark.isTight ? 3.2 : 4.5, mark.markDone]]
      : [
        ...lines.map((line, i) => [sweep(line), YELLOW, r((line.bottom - line.top) * 0.86), clamp(mark.sweepDone * lines.length - i, 0, 1)]),
        ...(mark.mark === "circle" && lines.length === 1 ? [circle(lines[0])] : lines.map(underline)).map((d, i, all) => [d, INK, 2.4, clamp(mark.markDone * all.length - i, 0, 1)]),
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
    const from = { x: clamp(to.x + 34, x + 60, x + w - 16), y: below ? y - 3 : y + h + 3 };
    const way = below ? 1 : -1;
    const bend = { x: from.x + 4, y: to.y + way * 6 };
    const angle = Math.atan2(to.y - bend.y, to.x - bend.x);
    const wing = (turn) => `L${r(to.x - 9 * Math.cos(angle + turn))} ${r(to.y - 9 * Math.sin(angle + turn))}`;
    set(arrow, "d", `M${r(from.x)} ${r(from.y)} Q${r(bend.x)} ${r(bend.y)} ${r(to.x)} ${r(to.y)} ${wing(0.55)} M${r(to.x)} ${r(to.y)} ${wing(-0.55)}`);
    set(arrow, "stroke-dasharray", `${done} 2`);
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
      const length = lines.reduce((sum, { left, right }) => sum + right - left, 0);
      const isTick = now.mark === "tick";
      const SWEEP = isTick ? 0 : clamp(length * 2, 260, 700);
      const part = (from, ms) => (speed ? clamp((spent - from) / ms, 0, 1) : 1);
      const inView = lines.length > 0 && lines[0].top > area.top - 4 && lines.at(-1).bottom < area.bottom + 4;
      if (lines.length > 0) {
        now.sweepDone = isTick ? 1 : part(GLIDE, SWEEP);
        now.markDone = part(GLIDE + SWEEP, MARK);
        const parked = isTick ? 0 : ease(part(GLIDE + SWEEP + MARK, PARK));
        const first = lines[0];
        const end = lines.at(-1);
        const glide = ease(part(0, GLIDE));
        // Along the words while highlighting, then round them.
        const line = lines[Math.min(lines.length - 1, Math.floor(now.sweepDone * lines.length))];
        const along = now.sweepDone === 1 ? 1 : (now.sweepDone * lines.length) % 1;
        let tip = isTick ? { x: end.right + 14, y: end.bottom + 2 } : { x: mix(line.left, line.right, along), y: mix(first.top, first.bottom, 0.8) + line.top - first.top };
        if (now.markDone > 0 && now.markDone < 1 && !isTick) {
          const turn = -0.8 - now.markDone * Math.PI * 2;
          tip = now.mark === "circle" && lines.length === 1
            ? { x: (first.left + first.right) / 2 + Math.cos(turn) * ((first.right - first.left) / 2 + 9), y: (first.top + first.bottom) / 2 + Math.sin(turn) * 16 }
            : { x: mix(end.left, end.right, now.markDone), y: end.bottom + 2 };
        }
        const start = now.from;
        at = { x: mix(start.x, tip.x, glide), y: mix(start.y, tip.y, glide) - Math.sin(glide * Math.PI) * 26, turn: mix(start.turn, TILT, glide), size: mix(start.size, 0.86, glide), opacity: 1 };
        if (!isTick && now.note) {
          const spot = placeCard(lines);
          const rest = { x: spot.x + 26, y: spot.y + spot.h - 58 };
          at = { ...at, x: mix(at.x, rest.x, parked), y: mix(at.y, rest.y, parked), turn: mix(at.turn, Math.sin(time / 420) * (level > 0.08 ? 4 : 1.5), parked) };
          cardShown = parked;
          style(card, "transform", `translate(${r(spot.x)}px, ${r(spot.y + (1 - parked) * 8)}px)`);
          drawArrow(spot, ease(part(GLIDE + SWEEP + MARK + PARK * 0.6, PARK)));
        }
        // Scrolled away by the person: do not float over some other line.
        if (!inView && glide === 1 && !(isTick && spent < 1200)) {
          at.opacity = 0;
          cardShown = 0;
        }
        now.busy = parked < 1;
      }
    } else {
      const place = seat();
      if (place) {
        const back = leftFrom ? (calm.matches ? 1 : clamp((time - leftAt) / GLIDE, 0, 1)) : 1;
        const t = ease(back);
        const from = leftFrom ?? { x: place.x, y: place.y, turn: 0, size: place.size };
        const hop = mood === "happy" && !calm.matches ? Math.abs(Math.sin(time / 170)) * 5 : 0;
        const sway = calm.matches ? 0 : mood === "listening" ? 7 : mood === "talking" ? Math.sin(time / 380) * 5 : Math.sin(time / 900) * 2;
        at = { x: mix(from.x, place.x, t), y: mix(from.y, place.y, t) - Math.sin(t * Math.PI) * 26 - hop, turn: mix(from.turn, sway, t), size: mix(from.size, place.size, t), opacity: stays ? 1 : 1 - t };
        if (back === 1) leftFrom = null;
      }
    }

    for (const mark of [...marks, ...ticks]) {
      const lines = linesOf(mark.range);
      style(mark.group, "display", lines.length ? "inline" : "none");
      if (lines.length) drawMark(mark, lines);
    }
    const visible = at && !hidden && !away && at.opacity > 0.01;
    style(body, "opacity", visible ? String(r(at.opacity * 100) / 100) : "0");
    style(card, "opacity", hidden || away ? "0" : String(r(cardShown * 100) / 100));
    style(arrow, "opacity", hidden || away || cardShown < 0.6 ? "0" : "1");
    if (at) {
      last = at;
      const face = now ? (now.busy ? "pointing" : mood === "idle" || mood === "talking" ? (Math.floor(time / 1600) % 3 === 0 ? "pointing" : mood) : mood) : mood;
      show(at.x, at.y, at.turn, at.size, face, level, time);
    }
    // Ink has to follow the page as it scrolls, so it keeps going while there is anything to see.
    if (!hidden && (visible || marks.length || ticks.length)) wake();
  }

  const position = () => {
    const place = seat();
    return last ?? { x: place?.x ?? 0, y: place?.y ?? 0, turn: 0, size: place?.size ?? 1 };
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
      for (const node of [card, body, arrow]) style(node, "opacity", "0");
      wake();
    },
    remove() {
      cancelAnimationFrame(frame);
      frame = -1;
      for (const node of [inkLayer, penLayer, card]) node.remove();
    },
  };
  wake();
  return pen;
}
return { createPen };
})();
