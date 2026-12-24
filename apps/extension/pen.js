// Made from apps/yaani/embed/pen.js by scripts/extension-pen.mjs. Change that file, not this one.
globalThis.yaaniPen ??= (() => {
// Yaani's pen: a small hooded character. It takes out a highlighter, walks through the terms, marks the exact words and writes a short note.
// Used on the website that shows the terms (by v1.js) and inside the widget when the terms are not on screen.
// It only draws on top of the page. It never changes the page's HTML and never takes a click.

const SVG = "http://www.w3.org/2000/svg";
const INK = "#15171c";
const YELLOW = "#ffe03d";
const GOOD = "#0b6b46";
const GLIDE = 460;
const MARK = 420;
const PARK = 380;
/** Lifting the marker from the end of one stroke to the start of the next. */
const LIFT = 170;
/** Leans back while marking, so the body stays under the line and off the words being marked. */
const TILT = 10;
/** A thin, soft edge, so the white hood still shows on a white page. */
const EDGE = "#5b6188";
const GLOW = "#e9f7ff";
/** From the highlighter's tip, at 0,0, to the feet and to the far side of the hood. */
const FEET = { x: 31, y: 70 };
const REACH = 56;
/** Its size on the page: 60px tall, about two and a half lines of text. */
const SIZE = 0.86;
/** Smaller while it marks, so it hides less of the line. */
const MARKING_SIZE = 0.56;
/** Space between the words and the note, where the arrow goes. */
const GAP = 30;

const clamp = (value, low, high) => Math.max(low, Math.min(Math.max(low, high), value));
/** How a person's hand travels: a gentle start, quickest in the middle, a gentle stop. */
const ease = (t) => t * t * t * (10 - 15 * t + 6 * t * t);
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

/** Where the tip is when the character leans over but its feet stay in place. */
function lean({ x, y, size }, turn) {
  const angle = (turn * Math.PI) / 180;
  return {
    x: x + size * (FEET.x - FEET.x * Math.cos(angle) + FEET.y * Math.sin(angle)),
    y: y + size * (FEET.y - FEET.x * Math.sin(angle) - FEET.y * Math.cos(angle)),
  };
}

/** Standing still. `swing` is in degrees, `stretch` is a share of its height, and `step` is how far its legs have run. */
const STILL = { swing: 0, swingPace: 0, stretch: 0, stretchPace: 0, step: 0, speed: 0, vx: 0, vy: 0 };
/** Pixels per millisecond that count as full speed. */
const FAST = 0.8;
const MAX_SWING = 14;
const MAX_STRETCH = 0.06;
/** Springs: how hard they pull back, and how soon they stop. Loose enough to overshoot once, as a real body does. */
const PULL = 170;
const DRAG = 13;

/** The body hangs from the highlighter on springs, so it trails behind, stretches, and settles after a stop. `ms` is the time since the last frame. */
function nextMotion(motion, { vx, vy }, ms) {
  let { swing, swingPace, stretch, stretchPace, step } = motion;
  const time = clamp(ms, 0, 64);
  const follow = 1 - Math.exp(-time / 45);
  const near = (from, to) => mix(from, clamp(to, -2 * FAST, 2 * FAST), follow);
  const [x, y] = [near(motion.vx, vx), near(motion.vy, vy)];
  const speed = clamp(Math.hypot(x, y) / FAST, 0, 1);
  const [swingTo, stretchTo] = [clamp(x / FAST, -1, 1) * MAX_SWING, speed * MAX_STRETCH];
  // Short steps keep the springs steady when a frame comes late.
  const steps = Math.ceil(time / 8);
  const dt = steps ? time / steps / 1000 : 0;
  for (let i = 0; i < steps; i++) {
    swingPace += ((swingTo - swing) * PULL - swingPace * DRAG) * dt;
    swing += swingPace * dt;
    stretchPace += ((stretchTo - stretch) * PULL * 1.6 - stretchPace * DRAG) * dt;
    stretch += stretchPace * dt;
  }
  step += time * 0.024 * speed;
  return { swing, swingPace, stretch, stretchPace, step, speed, vx: x, vy: y };
}

/** Light comes from the upper left, which makes the flat shapes look round. Each stop is [offset, colour, opacity]. */
const PAINTS = {
  cloth: { at: [0.34, 0.24, 0.8], stops: [[0, "#ffffff"], [0.45, "#f5f6fd"], [0.78, "#cdd2ee"], [1, "#979ecb"]] },
  dark: { at: [0.35, 0.25, 0.8], stops: [[0, "#6d7399"], [0.5, "#2b2e42"], [1, "#101118"]] },
  visor: { at: [0.42, 0.12, 0.95], stops: [[0, "#454b78"], [0.45, "#1c1e30"], [1, "#08090e"]] },
  halo: { at: [0.5, 0.5, 0.5], stops: [[0, "#7cc8ff", 0.75], [1, "#7cc8ff", 0]] },
  shadow: { at: [0.5, 0.5, 0.5], stops: [[0, "#262a4a", 0.42], [1, "#262a4a", 0]] },
  ink: { stops: [[0, "#fff6b0"], [0.35, YELLOW], [0.72, "#f7c91f"], [1, "#c98f00"]] },
  cap: { stops: [[0, "#6d7399"], [0.35, "#2b2e42"], [1, "#0c0d13"]] },
};
let painted = 0;

/** Adds the paints and returns the fill for each. Names are different for each pen, as one page can hold several. */
function addPaints(parent) {
  const defs = element("defs", {}, parent);
  const own = `yaani-${(painted += 1)}-${Math.random().toString(36).slice(2, 8)}`;
  return Object.fromEntries(Object.entries(PAINTS).map(([name, { at, stops }]) => {
    const id = `${own}-${name}`;
    const paint = at
      ? element("radialGradient", { id, cx: at[0], cy: at[1], r: at[2] }, defs)
      : element("linearGradient", { id, x1: 0, y1: 0, x2: 1, y2: 0 }, defs);
    for (const [offset, color, opacity = 1] of stops) element("stop", { offset, "stop-color": color, "stop-opacity": opacity }, paint);
    return [name, `url(#${id})`];
  }));
}

/** The highlighter it holds up, with the tip at 0,0. */
function drawMarker(parent, paint) {
  const edge = { stroke: "#4a3b10", "stroke-width": 1, "stroke-linejoin": "round" };
  element("path", { d: "M-4 12 L-3.6 3.2 L4 0 L4 12Z", fill: paint.ink, ...edge }, parent);
  element("path", { d: "M-4.5 11 H4.5 L7.5 18 H-7.5Z", fill: paint.cap }, parent);
  element("rect", { x: -7.5, y: 17.5, width: 15, height: 34, rx: 4.5, fill: paint.ink, ...edge }, parent);
  element("path", { d: "M-7.5 44 H7.5 V47 A4.5 4.5 0 0 1 3 51.5 H-3 A4.5 4.5 0 0 1 -7.5 47Z", fill: paint.cap }, parent);
  element("path", { d: "M-4 22 V38", fill: "none", stroke: "#fff", "stroke-width": 2, "stroke-linecap": "round", opacity: 0.75 }, parent);
}

const clothOf = (paint) => ({ fill: paint.cloth, stroke: EDGE, "stroke-width": 1, "stroke-linejoin": "round" });

/** One leg with its shoe, on its own so that it can run. */
function drawLeg(parent, paint, x) {
  const leg = element("g", {}, parent);
  element("rect", { x: x - 4.2, y: 56, width: 8.4, height: 11, rx: 3, fill: paint.dark }, leg);
  element("path", { d: `M${x - 6} 67.5 Q${x - 6} 63.5 ${x} 63.5 Q${x + 6} 63.5 ${x + 6} 67.5 Q${x + 6} 70 ${x + 3.5} 70 H${x - 3.5} Q${x - 6} 70 ${x - 6} 67.5Z`, ...clothOf(paint) }, leg);
  return leg;
}

function drawHoodie(parent, paint) {
  element("path", { d: "M20 46 Q31 40 43 46 C46 51 47 56 46 60 Q45 63.5 40 63.5 H23 Q18 63.5 17 60 C16 56 17 51 20 46Z", ...clothOf(paint) }, parent);
  // The hood keeps the light off the top of the hoodie.
  element("ellipse", { cx: 31.5, cy: 45.5, rx: 13, ry: 4, fill: paint.shadow }, parent);
  element("path", { d: "M27.5 55 L30.7 58.2 L36.5 51.5", fill: "none", stroke: EDGE, "stroke-width": 2.4, "stroke-linecap": "round", "stroke-linejoin": "round" }, parent);
}

/** The hood, with the point at its back blown by x and y. */
const hoodPath = (x, y) => `M9 28 C9 12 20 4 34 4 C41 4 ${r(49 + x * 0.5)} ${r(3.5 + y * 0.6)} ${r(55 + x)} ${r(3.5 + y)} Q${r(57.5 + x)} ${r(4 + y)} ${r(56 + x)} ${r(6.8 + y)} `
  + `C${r(53.5 + x * 0.5)} ${r(10.5 + y * 0.5)} 53 13 54 16 C57.5 27 55.5 38 48 43 C40 48 22 48 15 42.5 C11 39 9 33 9 28Z`;

/** Hood and visor, without the face. Returns the hood, whose point flutters. */
function drawHead(parent, paint) {
  const hood = element("path", { d: hoodPath(0, 0), ...clothOf(paint) }, parent);
  element("path", { d: "M46 7.5 C51.5 15 53 26 49.5 35", fill: "none", stroke: "#8b92c2", "stroke-width": 1.2, "stroke-linecap": "round", opacity: 0.6 }, parent);
  // The hood's thick edge, then the glossy visor set into it.
  element("rect", { x: 11.8, y: 11.5, width: 36.6, height: 31, rx: 14.5, fill: "#a9b0d8" }, parent);
  element("rect", { x: 12.8, y: 13, width: 35.2, height: 29.4, rx: 14, fill: "#eef0fb" }, parent);
  element("rect", { x: 14, y: 13.5, width: 33, height: 27.5, rx: 13, fill: paint.visor }, parent);
  element("path", { d: "M17.5 23 C18.5 18 22 15.6 28 15.4", fill: "none", stroke: "#fff", "stroke-width": 1.8, "stroke-linecap": "round", opacity: 0.6 }, parent);
  element("path", { d: "M34 39.3 C40 39 44 36 45.2 31", fill: "none", stroke: "#8fa2ff", "stroke-width": 1.2, "stroke-linecap": "round", opacity: 0.6 }, parent);
  return hood;
}

/** The lit eyes and mouth. Returns a function that sets the expression. */
function drawFace(parent, paint) {
  const face = element("g", {}, parent);
  const halos = [23, 38].map((x) => element("circle", { cx: x, cy: 26, r: 8, fill: paint.halo }, face));
  const open = element("g", {}, face);
  const eyes = [23, 38].map((x) => ({ x, node: element("ellipse", { cx: x, cy: 26, rx: 3.3, ry: 4.7, fill: GLOW }, open) }));
  const line = { fill: "none", stroke: GLOW, "stroke-width": 2.8, "stroke-linecap": "round" };
  const shut = element("path", { d: "M19.5 26.5 H26.5 M34.5 26.5 H41.5", ...line }, face);
  const glad = element("path", { d: "M19 28.5 Q23 21 27 28.5 M34 28.5 Q38 21 42 28.5", ...line }, face);
  const smile = element("path", { d: "M27.7 34.6 Q30.5 37 33.3 34.6", ...line, "stroke-width": 2.2 }, face);
  const mouth = element("ellipse", { cx: 30.5, cy: 35.2, rx: 3, ry: 1, fill: GLOW }, face);

  return (mood, level, now, [dx, dy]) => {
    const blink = now % 3700 < 130;
    const happy = mood === "happy";
    const listening = mood === "listening";
    style(glad, "display", happy ? "inline" : "none");
    style(shut, "display", !happy && blink ? "inline" : "none");
    style(open, "display", happy || blink ? "none" : "inline");
    for (const [i, { x, node }] of eyes.entries()) {
      for (const lit of [node, halos[i]]) {
        set(lit, "cx", String(r(x + dx)));
        set(lit, "cy", String(r(26 + dy)));
      }
      set(node, "ry", listening ? "5.6" : "4.6");
    }
    const talking = level > 0.08 && !listening;
    style(mouth, "display", talking || listening ? "inline" : "none");
    style(smile, "display", talking || listening ? "none" : "inline");
    set(mouth, "rx", listening ? "1.8" : String(r(2.8 + level * 1.2)));
    set(mouth, "ry", listening ? "1.8" : String(r(0.8 + level * 2.8)));
  };
}

/** Moves a value towards another as a muscle does: it speeds up gently, slows down gently and never overshoots. */
function follow({ at, pace }, to, ms, quick = 0.013) {
  const pull = pace + quick * (at - to);
  const left = Math.exp(-quick * ms);
  return { at: to + (at - to + pull * ms) * left, pace: (pace - quick * pull * ms) * left };
}

/** One arm: where its hand and elbow are, where its fingers point (0 is right, -90 is up), and how straight they are, from 0 to 1. */
const arm = (x, y, elbowX, elbowY, aim, index, fingers) => ({ x, y, elbowX, elbowY, aim, index, fingers });
/** Both arms with the head and eyes. `tilt` shifts its weight from one foot to the other. */
const pose = (right, left, head = 0, look = 0, tilt = 0) => ({
  handX: right.x, handY: right.y, elbowX: right.elbowX, elbowY: right.elbowY, aim: right.aim, index: right.index, fingers: right.fingers,
  leftX: left.x, leftY: left.y, leftElbowX: left.elbowX, leftElbowY: left.elbowY, leftAim: left.aim, leftIndex: left.index, leftFingers: left.fingers,
  head, lookX: look, lookY: 0, tilt,
});
const HANGING = arm(13, 59, 11, 52, 105, 0.35, 0.35);
const ON_HIP = arm(18, 58, 5, 56, 20, 0.3, 0.3);
/** What people do with their hands while they explain something. */
const EXPLAIN = [
  pose(arm(50, 47, 47, 58, -25, 1, 1), arm(20, 58, 9, 57, 15, 0.7, 0.7), 3, 0, 1.5), // an open palm: "see, this is"
  pose(arm(35, 54, 48, 60, -180, 0.7, 0.7), arm(10, 50, 11, 59, -150, 1, 1), -2, 0, -1), // a hand on the chest: "I'd say"
  pose(arm(52, 39, 55, 51, -90, 1, 0), arm(20, 58, 8, 56, 15, 0.4, 0.4), -4, 0, -1.5), // one finger up: "one thing"
  pose(arm(50, 54, 50, 47, 10, 1, 1), arm(12, 54, 11, 47, 170, 1, 1), 4), // both palms down: "that's settled"
  pose(arm(50, 49, 46, 58, 0, 1, 0), ON_HIP, 5, 2.5, 2), // pointing at the note beside it
  pose(arm(51, 42, 52, 55, -60, 1, 1), arm(10, 42, 10, 55, -120, 1, 1), -4), // hands apart: "all of it"
  pose(arm(37, 51, 50, 60, -180, 1, 0), arm(25, 55, 11, 61, 0, 1, 1), 3, -1.5, -1), // counting on the other palm: "first, then"
  pose(arm(48, 54, 48, 60, -20, 1, 1), arm(14, 54, 14, 60, -160, 1, 1), -3, 0, 1), // both palms up: "so what's left?"
];
const ORDER = [0, 6, 2, 5, 3, 7, 4, 1, 5, 6, 0, 3, 2, 7];
/** How long it holds each one. People change about once a phrase, not once a word. */
const PHRASE = 1000;
/** Its left hand follows the right one a moment later. Two hands moving as one look like a machine. */
const LAG = 110;
/** How often it waves at the person while it waits. */
const HELLO_EVERY = 9000;

/** What it does with its hands, head and eyes in each mood. `ground` is 1 when it is standing, and `isWaiting` is true when it has nothing to do. */
function gesture(mood, level, now, ground, isWaiting = false) {
  const wave = (ms, size) => Math.sin(now / ms) * size;
  if (mood === "happy") return pose(arm(53, 34, 57, 47, -80 + wave(95, 38), 1, 1), arm(8, 35, 5, 47, -100 - wave(95, 38), 1, 1), wave(170, 7), 0, wave(170, 2));
  // A hand behind the ear.
  if (mood === "listening") return pose(arm(52, 32, 57, 46, -105, 1, 1), ON_HIP, 8 + wave(700, 2), 0, 2);
  // A finger tapping its chin, with the other hand holding that elbow.
  if (mood === "thinking") return { ...pose(arm(37, 45 + wave(200, 0.9), 50, 58, -125, 1, 0), arm(38, 58, 18, 63, 0, 0.6, 0.6), -6 + wave(600, 3), 3 + wave(600, 0.8), -1), lookY: -2.5 };
  if (mood === "pointing") {
    // Standing, it points up at the line. Marking, its free hand hangs back for balance and its eyes stay on the tip.
    const right = ground > 0.5 ? arm(52, 40, 55, 52, -110, 1, 0) : arm(50, 55, 51, 48, 40, 0.6, 0.6);
    return { ...pose(right, ON_HIP, -5, -3), lookY: -2.5 };
  }
  if (mood === "talking") {
    const phrase = (time) => EXPLAIN[ORDER[Math.floor(Math.max(0, time) / PHRASE) % ORDER.length]];
    const [hand, late] = [phrase(now), phrase(now - LAG)];
    // The hands beat and the head nods with the voice.
    return {
      ...hand, leftX: late.leftX, leftY: late.leftY - level * 2 + wave(170, 0.5), leftElbowX: late.leftElbowX, leftElbowY: late.leftElbowY, leftAim: late.leftAim, leftIndex: late.leftIndex, leftFingers: late.leftFingers,
      handY: hand.handY - level * 2.5 + wave(150, 0.6), head: hand.head + level * 3 + wave(330, 1),
    };
  }
  const part = now % HELLO_EVERY;
  if (isWaiting && part > HELLO_EVERY - 1500) return pose(arm(53, 35, 57, 48, -80 + wave(110, 32), 1, 1), HANGING, 5, 0, 1.5);
  // Now and then it looks round, and at the person the rest of the time.
  const look = part > 2600 && part < 3400 ? 3 : part > 3400 && part < 4200 ? -3 : 0;
  return pose(arm(49 + wave(900, 0.6), 58, 50, 51, 75, 0.35, 0.35), { ...HANGING, x: HANGING.x - wave(900, 0.6) }, wave(1100, 1.5) + look * 1.6, look, wave(1300, 0.8));
}

/** Where the hand is on the marker when the tip is at 0,0, and the pocket behind its back where the marker stays. */
const GRIP = { x: 1, y: 43 };
const POCKET = arm(15, 58, 4, 54, 20, 0.2, 0.2);
/** The part of the time it spends reaching for the marker, before it comes out. */
const REACHING = 0.35;

/**
 * The left arm while it takes the marker out, holds it and puts it back. `held` is 0 when the marker is away and 1 when it marks.
 * `wrist` turns the marker about its tip, which stays where it is. `out` is how far out of the pocket the marker is.
 */
function hold(at, held, wrist) {
  const reach = ease(clamp(held / REACHING, 0, 1));
  const out = ease(clamp((held - REACHING) / (1 - REACHING), 0, 1));
  const angle = (wrist * Math.PI) / 180;
  const grip = arm(GRIP.x * Math.cos(angle) - GRIP.y * Math.sin(angle), GRIP.x * Math.sin(angle) + GRIP.y * Math.cos(angle), 11, 55, wrist, 0.3, 0.3);
  const free = arm(at.leftX, at.leftY, at.leftElbowX, at.leftElbowY, at.leftAim, at.leftIndex, at.leftFingers);
  const part = (name) => mix(mix(free[name], POCKET[name], reach), grip[name], out);
  return { leftX: part("x"), leftY: part("y"), leftElbowX: part("elbowX"), leftElbowY: part("elbowY"), leftAim: part("aim"), leftIndex: part("index"), leftFingers: part("fingers"), out };
}

/** An arm and its hand, which bend and point. `flip` is -1 for the left hand, whose thumb is on the other side. Returns a function that places them. */
function drawArm(parent, shoulder, flip) {
  const limb = element("g", {}, parent);
  const sleeve = [[EDGE, 11], ["#b9c0e2", 9.4], ["#fff", 5]].map(([stroke, width], i) =>
    element("path", { fill: "none", stroke, "stroke-width": width, "stroke-linecap": "round", ...(i === 2 && { transform: "translate(-0.4 -1.3)" }) }, limb));
  const hand = element("g", {}, limb);
  // A light edge under the dark glove, so it shows in front of the visor too.
  const layers = [["#8b92c2", 4.2], ["#24273a", 2.9]].map(([stroke, width]) => {
    const glove = element("g", { fill: "none", stroke, "stroke-width": width, "stroke-linecap": "round" }, hand);
    element("circle", { cx: 0.5, cy: 0, r: width > 3 ? 3.1 : 3, fill: stroke }, glove);
    element("path", { d: "M0 -2.5 L2.2 -5.6" }, glove);
    return [-2.6, 0.1, 2.7].map((y) => ({ y, node: element("path", {}, glove) }));
  });
  element("circle", { cx: -0.6, cy: -1.2, r: 1.5, fill: "#6d7399", opacity: 0.8 }, hand);

  return ({ x, y, elbowX, elbowY, aim, index, fingers }) => {
    for (const path of sleeve) set(path, "d", `M${shoulder} 50 Q${r(elbowX)} ${r(elbowY)} ${r(x)} ${r(y)}`);
    set(hand, "transform", `translate(${r(x)} ${r(y)}) rotate(${r(aim)}) scale(1 ${flip})`);
    for (const nodes of layers) nodes.forEach(({ y: across, node }, i) => {
      const long = 2.5 + (i === 0 ? index * 6 : fingers * (i === 1 ? 5.8 : 4.8));
      set(node, "d", `M1.5 ${r(across * 0.8)} L${r(long)} ${r(across * (0.8 + long * 0.06))}`);
    });
  };
}

/** The character, drawn with the tip of its highlighter at 0,0 and its body below and to the right. `side` is -1 when it faces the other way. */
function drawPen(parent) {
  const pen = element("g", {}, parent);
  const paint = addPaints(pen);
  const shadow = element("ellipse", { cx: FEET.x, cy: FEET.y, rx: 21, ry: 3.4, fill: paint.shadow }, pen);
  const figure = element("g", {}, pen);
  // Behind the body, so it comes out from behind its back.
  const marker = element("g", {}, figure);
  drawMarker(marker, paint);
  const legs = [24.5, 38.5].map((x) => ({ x, node: drawLeg(figure, paint, x) }));
  drawHoodie(figure, paint);
  const head = element("g", {}, figure);
  const hood = drawHead(head, paint);
  const showFace = drawFace(head, paint);
  const [placeLeft, placeRight] = [drawArm(figure, 21, -1), drawArm(figure, 42, 1)];
  let muscles = Object.fromEntries(Object.entries(gesture("idle", 0, 0, 1)).map(([part, at]) => [part, { at, pace: 0 }]));
  let shown = 0;

  // `ground` is 1 when it stands on something and 0 in the air, where it has no shadow.
  return ({ x, y, turn, size, side = 1, ground = 1, held = 0 }, mood, level, now, { motion, calm, isWaiting }) => {
    // Each part eases from one gesture to the next instead of jumping.
    const ms = calm ? 1e4 : clamp(now - shown, 0, 64);
    shown = now;
    const next = gesture(mood, level, calm ? 0 : now, ground, isWaiting && !calm);
    muscles = Object.fromEntries(Object.entries(next).map(([part, to]) => [part, follow(muscles[part], to, ms)]));
    const at = Object.fromEntries(Object.entries(muscles).map(([part, { at: value }]) => [part, value]));

    const { swing, stretch, step, speed } = motion;
    // Standing, it leans from its feet. In the air it hangs from the tip, which stays exactly on the words.
    const sway = swing + at.tilt * ground;
    const rock = lean({ x: 0, y: 0, size }, sway);
    set(pen, "transform", `translate(${r(x + rock.x * ground)} ${r(y + rock.y * ground)}) rotate(${r((turn + sway) * side)}) scale(${r(size * side * 100) / 100} ${r(size * 100) / 100})`);
    const breath = calm ? 0 : Math.sin(now / 620) * 0.008 * ground;
    const tall = 1 + stretch + breath;
    const wide = 1 - stretch * 0.7 - breath;
    set(figure, "transform", `translate(${r(FEET.x * (1 - wide) * ground)} ${r(FEET.y * (1 - tall) * ground)}) scale(${Math.round(wide * 1000) / 1000} ${Math.round(tall * 1000) / 1000})`);

    const run = Math.sin(step) * speed;
    legs.forEach(({ x: hip, node }, i) => set(node, "transform", `translate(0 ${r(-Math.max(0, i ? run : -run) * 2.5)}) rotate(${r((i ? run : -run) * 38)} ${hip} 56)`));
    placeRight({ ...at, x: at.handX + run * 3, y: at.handY - speed * 3 - Math.abs(run) * 2 });
    // The wrist keeps the marker steady while the body swings under it.
    const { out, ...left } = hold({ ...at, leftX: at.leftX - run * 3, leftY: at.leftY - Math.abs(run) * 2 }, held, -swing * 0.6);
    placeLeft({ x: left.leftX, y: left.leftY, elbowX: left.leftElbowX, elbowY: left.leftElbowY, aim: left.leftAim, index: left.leftIndex, fingers: left.leftFingers });
    style(marker, "display", out > 0 ? "inline" : "none");
    set(marker, "transform", `translate(${r(left.leftX)} ${r(left.leftY)}) rotate(${r(-swing * 0.6 - (1 - out) * 120)}) scale(${r((0.3 + out * 0.7) * 100) / 100}) translate(${-GRIP.x} ${-GRIP.y})`);
    // The head follows a little late, and the hood's point flies out behind.
    set(head, "transform", `translate(0 ${r(calm ? 0 : Math.sin(now / 620 - 0.6) * 0.7 * ground - Math.abs(run) * 1.2)}) rotate(${r(at.head - swing * 0.45)} 31 43)`);
    const flutter = calm ? 0 : Math.sin(now / (speed > 0.15 ? 55 : 480)) * (0.8 + speed * 2);
    set(hood, "d", hoodPath(r(clamp(-swing * 0.3, -3, 5) + speed * 2), r(flutter - speed * 5)));

    style(shadow, "opacity", String(r(ground)));
    showFace(mood, level, now, [at.lookX, at.lookY]);
  };
}

const SPARKS = 10;
const SPARK_LIFE = 560;
/** Small stars it leaves behind when it flies, and throws up when it is happy. */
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

/** The strokes drawn over the highlight: round the words, under them, or a tick after them. */
function inkOf({ mark, isTight }, lines) {
  if (mark === "tick") return [tickAt(lines.at(-1), isTight)];
  return mark === "circle" && lines.length === 1 ? [circle(lines[0])] : lines.map(underline);
}
/** The share of a stroke's time spent bringing the hand back from the end of the one before. */
const BACK = 0.55;
/** Extra time for each further line, so the hand has time to come back. */
const NEXT_LINE = 300;
/** How much of stroke `i` is drawn when `done` of all `count` strokes is. */
function drawn(done, count, i) {
  const back = i > 0 ? BACK : 0;
  return ease(clamp((done * count - i - back) / (1 - back), 0, 1));
}

/**
 * find(words): where the words are now, or null.
 * avoid(): boxes of the lines being explained. The note never goes on top of them.
 * seat(): where the pen rests, { x, y, size }. x and y are the tip of its highlighter.
 * bounds(): the visible part of the document. Nothing is drawn outside it.
 * onlyBelow: whether the note must go under the lines, where room is kept for it.
 * stays: whether it stays on its seat when it has nothing to show.
 * onTap(): the person tapped the character. Without it, it lets every click through.
 * @param {{ find: any, avoid: any, seat: any, bounds: any, stays?: boolean, onlyBelow?: boolean, onTap?: (() => void) | null }} options
 */
function createPen({ find, avoid, seat, bounds, stays = false, onlyBelow = false, onTap = null }) {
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
  const body = element("g", {}, penLayer);
  const show = drawPen(body);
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
  /** Lifts the marker off the page and sets it down somewhere else, as a hand does between strokes. */
  const carry = (from, to, t) => ({ x: mix(from.x, to.x, ease(t)), y: mix(from.y, to.y, ease(t)) - Math.sin(t * Math.PI) * 5 });
  /** Where the tip is while it draws these strokes one after another. */
  function tipOn(strokes, done) {
    const i = Math.min(strokes.length - 1, Math.floor(done * strokes.length));
    const spent = done * strokes.length - i;
    if (i > 0 && spent < BACK) return carry(pointOn(strokes[i - 1], 1), pointOn(strokes[i], 0), spent / BACK);
    return pointOn(strokes[i], drawn(done, strokes.length, i));
  }

  function drawMark(mark, lines) {
    const { group, strokes } = mark;
    const isTick = mark.mark === "tick";
    const wanted = isTick
      ? [[inkOf(mark, lines)[0], GOOD, mark.isTight ? 3.2 : 4.5, drawn(mark.markDone, 1, 0)]]
      : [
        ...lines.map((line, i) => [sweep(line), YELLOW, r((line.bottom - line.top) * 0.86), drawn(mark.sweepDone, lines.length, i)]),
        ...inkOf(mark, lines).map((d, i, all) => [d, INK, 2.4, drawn(mark.markDone, all.length, i)]),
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
      const more = isTick ? 0 : Math.max(0, lines.length - 1) * NEXT_LINE;
      const SWEEP = isTick ? 0 : clamp(length * 2, 260, 700) + more;
      const INKING = MARK + more;
      const part = (from, ms) => (speed ? clamp((spent - from) / ms, 0, 1) : 1);
      const inView = lines.length > 0 && lines[0].top > area.top - 4 && lines.at(-1).bottom < area.bottom + 4;
      if (lines.length > 0) {
        now.sweepDone = isTick ? 1 : part(GLIDE, SWEEP);
        const inkAt = GLIDE + SWEEP + (isTick ? 0 : LIFT);
        now.markDone = part(inkAt, INKING);
        const parked = isTick ? 0 : ease(part(inkAt + INKING, PARK));
        const end = lines.at(-1);
        const glide = ease(part(0, GLIDE));
        // Along the words while highlighting, then along the ink itself.
        const [sweeps, ink] = [lines.map(sweep), inkOf(now, lines)];
        const lifted = isTick ? 1 : part(GLIDE + SWEEP, LIFT);
        let tip = tipOn(ink, now.markDone);
        if (lifted < 1) tip = now.sweepDone < 1 ? tipOn(sweeps, now.sweepDone) : carry(pointOn(sweeps.at(-1), 1), tip, lifted);
        // After a tick it steps aside, off the words that follow.
        if (isTick) tip = carry(tip, { x: end.right + 14, y: end.bottom + 2 }, part(inkAt + INKING, PARK));
        const start = now.from;
        at = { x: mix(start.x, tip.x, glide), y: mix(start.y, tip.y, glide) - Math.sin(glide * Math.PI) * 26, turn: mix(start.turn, TILT, glide), size: mix(start.size, MARKING_SIZE, glide), opacity: 1, ground: 1 - glide, held: mix(start.held ?? 0, 1, glide) };
        // It puts the marker away once the tick is made.
        if (isTick) at.held *= 1 - ease(part(inkAt + INKING, PARK));
        // Turns round near the right edge, as on a phone, so its face stays on the screen.
        const side = clamp((innerWidth - REACH * MARKING_SIZE - at.x) / 8, -1, 1);
        at.side = mix(1, side, glide);
        if (!isTick && now.note) {
          const spot = placeCard(lines);
          const sway = calm.matches ? 0 : Math.sin(time / 420) * (level > 0.08 ? 3 : 1.5);
          const rest = lean({ x: spot.x + 10, y: spot.y + spot.h - 6 - FEET.y * SIZE, size: SIZE }, sway);
          at = { ...at, x: mix(at.x, rest.x, parked), y: mix(at.y, rest.y, parked), turn: mix(at.turn, sway, parked), size: mix(at.size, SIZE, parked), side: mix(at.side, 1, parked), ground: Math.max(at.ground, parked), held: at.held * (1 - parked) };
          cardShown = parked;
          style(card, "transform", `translate(${r(spot.x)}px, ${r(spot.y + (1 - parked) * 8)}px)`);
          drawArrow(spot, ease(part(inkAt + INKING + PARK * 0.6, PARK)));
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
        const sway = calm.matches ? 0 : mood === "listening" ? 5 : mood === "talking" ? Math.sin(time / 380) * 3 : Math.sin(time / 900) * 2;
        const tip = lean(place, sway);
        at = { x: mix(from.x, tip.x, t), y: mix(from.y, tip.y, t) - Math.sin(t * Math.PI) * 26 - hop, turn: mix(from.turn, sway, t), size: mix(from.size, place.size, t), opacity: stays ? 1 : 1 - t, ground: hop > 0 ? 0.6 : t, held: (from.held ?? 0) * (1 - t) };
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
    // Seen or not, a click must never land on a character that is not there.
    style(body, "pointerEvents", onTap && visible ? "auto" : "none");
    style(card, "opacity", hidden || away ? "0" : String(r(cardShown * 100) / 100));
    style(arrow, "opacity", hidden || away || cardShown < 0.6 ? "0" : "1");
    if (at) {
      // Only its own flights count. Scrolling the page must not throw it about.
      const flies = !calm.matches && last !== null && (now ? now.busy : leftFrom !== null);
      const ms = Math.max(1, time - shownAt);
      motion = calm.matches ? STILL : nextMotion(motion, flies ? { vx: (at.x - last.x) / ms, vy: (at.y - last.y) / ms } : { vx: 0, vy: 0 }, ms);
      shownAt = time;
      const middle = { x: at.x + FEET.x * at.size, y: at.y + 42 * at.size };
      const spread = Math.sin(time * 7.3);
      if (visible && motion.speed > 0.4) sparks.add(time, 110, { x: middle.x, y: middle.y + spread * 14, dx: -motion.vx * 40, dy: -motion.vy * 40, size: 0.8 });
      if (visible && !now && mood === "happy" && !calm.matches) sparks.add(time, 150, { x: middle.x + spread * 12, y: at.y + 14 * at.size, dx: spread * 26, dy: -16, size: 0.7 });
      last = at;
      const face = now ? (now.busy ? "pointing" : mood === "idle" || mood === "talking" ? (Math.floor(time / 1600) % 3 === 0 ? "pointing" : mood) : mood) : mood;
      show(at, face, level, time, { motion, calm: calm.matches, isWaiting: !now && !leftFrom });
    }
    sparks.show(time, !hidden && !away);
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
      style(body, "pointerEvents", "none");
      sparks.show(0, false);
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
