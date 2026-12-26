// Made from apps/yaani/embed/paper.js and pen.js by scripts/extension-pen.mjs. Change those files, not this one.
globalThis.yaaniPen ??= (() => {
// Yaani's character: a small sheet of paper, the contract itself, on your side. This file is its body: how it stands, moves, folds into a plane, rolls into a marker and is drawn.
// It is our own drawing and code, with no 3D library. pen.js decides where it goes and what it marks.

const INK = "#15171c";
/** The line it is drawn with. */
const EDGE = "#171b45";
/** Its feet, in the frame its hands are placed in. */
const FEET = { x: 31, y: 70 };

const clamp = (value, low, high) => Math.max(low, Math.min(Math.max(low, high), value));
/** How a person's hand travels: a gentle start, quickest in the middle, a gentle stop. */
const ease = (t) => t * t * t * (10 - 15 * t + 6 * t * t);
const mix = (a, b, t) => a + (b - a) * t;

const style = (node, name, value) => { if (node.style[name] !== value) node.style[name] = value; };
const r = (value) => Math.round(value * 10) / 10;

/** Standing still. `swing` is in degrees, `stretch` is a share of its height, and `step` is how far its legs have run. */
const STILL = { swing: 0, swingPace: 0, stretch: 0, stretchPace: 0, step: 0, speed: 0, vx: 0, vy: 0 };
/** Pixels per millisecond that count as full speed. */
const FAST = 0.8;
const MAX_SWING = 14;
const MAX_STRETCH = 0.06;
/** Springs: how hard they pull back, and how soon they stop. Loose enough to overshoot once, as a real body does. */
const PULL = 170;
const DRAG = 13;

/** The body is on springs, so it trails behind, stretches, and settles after a stop. `ms` is the time since the last frame. */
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

/** The sheet of paper that is its body, from its middle to its sides and from top to bottom. */
const SHEET = { W: 16, H: 46 };
const { W, H } = SHEET;
/** From the middle to the creases that make the keel you would hold a paper plane by. */
const KEEL = W / 3;
const TURN = Math.PI / 180;
/** The share of the time from `from` to `to` that has passed, eased. */
const phase = (t, from, to) => ease(clamp((t - from) / (to - from), 0, 1));

/**
 * Where a point of the sheet is while it folds: `fold` is 0 when it is flat and 1 when it is a plane, nose up.
 * First the top corners turn over on their creases, then the wings narrow to a dart, and the keel drops between them.
 */
function foldPaper(u, v, fold) {
  if (fold <= 0) return [u, v, 0];
  let [x, y, z] = [Math.abs(u), v, 0];
  const corners = Math.PI * phase(fold, 0, 0.5);
  const over = (x - (H / 2 - v)) * Math.SQRT1_2;
  if (over > 0) {
    // Straight out from the crease, so the paper turns and never stretches.
    const out = over * (Math.cos(corners) - 1) * Math.SQRT1_2;
    x += out;
    y += out;
    z = over * Math.sin(corners) + Math.min(over, 0.5) * (corners / Math.PI);
  }
  const narrow = phase(fold, 0.32, 0.85);
  x *= mix(1, Math.max(H / 2 - y, W) / H, narrow);
  const drop = phase(fold, 0.4, 1) * 82 * TURN;
  if (x < KEEL) {
    z -= (KEEL - x) * Math.sin(drop);
    x *= Math.cos(drop);
  } else {
    z += (x - KEEL) * 0.2 * phase(fold, 0.4, 1);
    x += KEEL * (Math.cos(drop) - 1);
  }
  return [u < 0 ? -x : x, y, z];
}

/** Rolled up along its length it is the barrel of a marker, and the yellow line on the page is the band round it. */
const BARREL = 5.6;
function rollPaper(u, v) {
    const angle = u / BARREL;
  return [Math.sin(angle) * BARREL, v, Math.cos(angle) * BARREL];
}

/** Standing, the sheet bows (`bow`, in degrees from bottom to top), and its top right corner curls over like a fringe (`curl`, 0 to 1). */
const CURL = 4.6;
function bendPaper([x, y, z], { bow, curl, wave, now }) {
  const over = (x + y - (W + H / 2)) * Math.SQRT1_2 + curl * 13;
  if (over > 0) {
    const [along, up] = [CURL * Math.sin(over / CURL) - over, CURL * (1 - Math.cos(over / CURL))];
    x += along * Math.SQRT1_2;
    y += along * Math.SQRT1_2;
    z += up;
  }
  const high = y + H / 2;
  z += Math.sin(high * 0.13 - now / 210) * wave * (high / H);
  const bend = (bow * TURN) / H;
  if (Math.abs(bend) < 1e-5) return [x, y, z];
  const angle = bend * high;
  return [x, Math.sin(angle) / bend - H / 2 - z * Math.sin(angle), (1 - Math.cos(angle)) / bend + z * Math.cos(angle)];
}

/** Seen from a little above. */
const ABOVE = 14 * TURN;
const EYE = 230;
/**
 * One point of the sheet as it is seen: x to the right, y down, and z towards the person.
 * `turn` is the way its top or nose points, clockwise from up. `yaw` turns it about its own length and `twist` wrings it.
 */
function seePaper(u, v, look) {
  const { fold, roll, yaw, twist, turn } = look;
  const flat = foldPaper(u, v, fold * (1 - roll));
  const loose = 1 - fold;
  const open = loose > 0.001 ? bendPaper(flat, { ...look, bow: look.bow * loose, curl: look.curl * loose, wave: look.wave * loose }) : flat;
  const [x, y, z] = roll > 0 ? rollPaper(u, v).map((to, i) => mix(open[i], to, roll)) : open;
  const about = (yaw + twist * loose * (v / H)) * TURN;
  const [ax, az] = [x * Math.cos(about) + z * Math.sin(about), z * Math.cos(about) - x * Math.sin(about)];
  const [cos, sin] = [Math.cos(turn * TURN), Math.sin(turn * TURN)];
  const [bx, by] = [ax * cos + y * sin, y * cos - ax * sin];
  const above = ABOVE * loose;
  const [cy, cz] = [by * Math.cos(above) - az * Math.sin(above), az * Math.cos(above) + by * Math.sin(above)];
  const near = EYE / (EYE - cz);
  return [bx * near, -cy * near, cz];
}

/** The squares the sheet is drawn with. Every crease runs along their edges, and the yellow line is a row of its own. */
const ACROSS = Array.from({ length: 13 }, (_, i) => -W + (i * W) / 6);
const DOWN = [...Array.from({ length: 7 }, (_, i) => (i * W) / 6), 20.5, 25, 29.2, 33, 37.5, 42, H];
const YELLOW_ROW = DOWN.indexOf(29.2);
/** Each face is its corners, as [column, row], whether it is part of the yellow line, and its edges that are edges of the paper. */
const FACES = ACROSS.slice(1).flatMap((_, i) => DOWN.slice(1).flatMap((__, j) => {
  const [a, b, c, d] = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]];
  const isLine = j === YELLOW_ROW && i > 0 && i < 11;
  const rim = [...(j === 0 ? [[a, b]] : []), ...(i === 11 ? [[b, c]] : []), ...(j === DOWN.length - 2 ? [[c, d]] : []), ...(i === 0 ? [[d, a]] : [])];
  const has = (corners) => rim.filter((edge) => edge.every((end) => corners.includes(end)));
  const face = (corners) => ({ corners: corners.map(([x, y]) => y * 13 + x), isLine, rim: has(corners).map((edge) => edge.map(([x, y]) => y * 13 + x)) });
  // The corners turn over on a diagonal, so the squares on it are two triangles.
  if (i >= 6 && i - 6 === j) return [face([a, b, c]), face([a, c, d])];
  if (i < 6 && 5 - i === j) return [face([a, b, d]), face([b, c, d])];
  return [face([a, b, c, d])];
}));

/** The light comes from the upper left, in front. */
const LIGHT = [-0.42, -0.55, 0.72];
/** In shade and in light: the front of the paper, its back, and the line it marked on itself. All one white sheet, so it never looks like two. */
const FRONT = [[214, 219, 236], [255, 255, 255]];
const UNDER = [[200, 206, 228], [240, 242, 250]];
const LINE = [[205, 158, 8], [255, 228, 74]];
const shade = ([dark, light], t) => `rgb(${dark.map((from, i) => Math.round(mix(from, light[i], t))).join()})`;

/** How its whole body moves in each mood. It turns, bows, wrings, steps and jumps, and the hands follow. */
const body = (yaw, bow, twist = 0, roll = 0, shift = 0, curl = 0.75, lift = 0) => ({ yaw, bow, twist, roll, shift, curl, lift });
/** One for each gesture in EXPLAIN, so the body says the same thing as the hands. */
const BODY = [
  body(-26, 16, 6, 3, 1.5, 0.8), // offers it to you
  body(16, -14, -8, -4, -2, 0.7), // leans back: "I'd say"
  body(-12, -20, 0, -3, 0, 0.55), // stands up tall
  body(4, 30, 0, 0, 0, 1), // a firm nod
  body(34, 12, 16, 7, 3, 0.8), // turns to the note
  body(0, -16, 0, 0, 0, 0.6), // opens up
  body(-30, 22, -14, 5, -2.5, 0.9), // bends over what it counts
  body(18, 6, 14, -7, 2, 0.75), // a shrug, wrung sideways
];
const JUMP_EVERY = 1500;
function bearing(mood, level, now, isWaiting = false) {
  const wave = (ms, size) => Math.sin(now / ms) * size;
  if (mood === "happy") {
    // Crouches, springs up with a full turn, and floats down.
    const t = (now % JUMP_EVERY) / JUMP_EVERY;
    const up = clamp((t - 0.2) / 0.6, 0, 1);
    const crouch = t < 0.2 ? Math.sin((t / 0.2) * Math.PI) : t > 0.8 ? Math.sin(((t - 0.8) / 0.2) * Math.PI) * 0.7 : 0;
    return body(360 * ease(up), crouch * 46 - Math.sin(up * Math.PI) * 14, wave(160, 8), wave(300, 4), 0, 0.6, Math.sin(up * Math.PI) * 13);
  }
  if (mood === "listening") return body(24 + wave(900, 4), 26 + wave(700, 4), 10, 8, 2, 0.95);
  if (mood === "thinking") return body(-20 + wave(1100, 9), -10 + wave(800, 5), 18, -6, wave(700, 2), 0.9);
  if (mood === "pointing") return body(-16, -14, -6, -4, 0, 0.7);
  if (mood === "talking") {
    const at = BODY[ORDER[Math.floor(now / PHRASE) % ORDER.length]];
    // It beats with the voice.
    return { ...at, bow: at.bow + level * 9 + wave(260, 3), yaw: at.yaw + wave(520, 4) };
  }
  const part = now % HELLO_EVERY;
  if (isWaiting && part > HELLO_EVERY - 1500) return body(-14, -10, 0, 6, 1, 0.5);
  // Now and then it stretches back, or peeks round its own edge.
  if (part > 2600 && part < 3400) return body(40, 6, 14, 3, 1, 0.9);
  if (part > 3400 && part < 4200) return body(-40, 6, -14, -3, -1, 0.9);
  if (part > 5600 && part < 6300) return body(0, -34, 0, 0, 0, 0.3);
  return body(wave(1500, 12), 8 + wave(900, 7), wave(1300, 8), wave(1300, 2), 0, 0.75 + wave(1700, 0.12));
}

/** A curve from `a` to `b`, setting off towards `c` and arriving from `d`. */
const curve = (a, c, d, b, t) => {
  const at = (axis) => a[axis] * (1 - t) ** 3 + 3 * c[axis] * t * (1 - t) ** 2 + 3 * d[axis] * t * t * (1 - t) + b[axis] * t ** 3;
  return { x: at("x"), y: at("y") };
};
/** Sets off gently and arrives still moving, or the other way round, so a flight and a stroke run into each other. */
const setOff = (t) => t * t * (2 - t);
const settle = (t) => 1 - setOff(1 - t);
/** A plane never stops dead at the end of a line. */
const coast = (t) => mix(t, t * t * (3 - 2 * t), 0.5);

/** How far it is folded at `t` of a flight: "off" to the words, or "land" where it will stand. `was` is how it set off. */
function planeAt(way, t, was) {
  if (way === "off") return mix(was, 1, phase(t, 0, 0.42));
  return Math.max(was, phase(t, 0, 0.34)) * (1 - phase(t, 0.56, 0.98));
}

/** Turns its nose towards a heading, the short way round. Both are in degrees, clockwise from up. */
function steer(heading, to, ms) {
  const short = ((((to - heading) % 360) + 540) % 360) - 180;
  return heading + short * (1 - Math.exp(-ms / 55));
}

/** A thin line with round ends through some points. */
function line(ctx, points, width, color) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  Object.assign(ctx, { lineWidth: width, strokeStyle: color, lineCap: "round", lineJoin: "round" });
  ctx.stroke();
}
function bent(ctx, [ax, ay], [bx, by], [cx, cy], width, color) {
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.quadraticCurveTo(bx, by, cx, cy);
  Object.assign(ctx, { lineWidth: width, strokeStyle: color, lineCap: "round", lineJoin: "round" });
  ctx.stroke();
}

/** A white hand with an ink edge, at 0,0, pointing right. `flip` is -1 for the left hand, whose thumb is on the other side. */
function drawHand(ctx, { x, y, aim, index, fingers }, flip) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(aim * TURN);
  ctx.scale(1, flip);
  for (const [color, more] of [[EDGE, 1.9], ["#fff", 0]]) {
    line(ctx, [[0, -1.6], [1.8, -4.6]], 2 + more, color);
    [-2, 0.1, 2.1].forEach((across, i) => {
      const long = 1.8 + (i === 0 ? index * 5.4 : fingers * (i === 1 ? 5 : 4.2));
      line(ctx, [[0.8, across * 0.8], [long, across * (0.8 + long * 0.06)]], 2 + more, color);
    });
    ctx.beginPath();
    ctx.arc(0, 0, 2.6 + more / 2, 0, 7);
    ctx.fillStyle = color;
    ctx.fill();
  }
  ctx.restore();
}

/** Its face and the small print under it, all on the sheet, so they bend and turn with it. */
function drawFace(ctx, see, look, { mood, level, now, lookX, lookY }) {
  const shown = 1 - phase(look.fold, 0.05, 0.4);
  const facing = Math.cos(look.yaw * TURN);
  if (shown <= 0 || facing < 0.12) return;
  ctx.save();
  ctx.globalAlpha *= shown;
  const on = (x, down) => see(x, H / 2 - down);
  const path = (points) => {
    ctx.beginPath();
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  };
  const steps = (count, at) => Array.from({ length: count + 1 }, (_, i) => at(i / count));
  for (const [from, to, down] of [[-11, 10, 37], [-11, 3, 40.6]]) line(ctx, steps(4, (t) => on(mix(from, to, t), down)), 1.1, "#b3b9d2");

  const oval = (x, down, rx, ry, color) => {
    path(steps(14, (t) => on(x + Math.cos(t * 2 * Math.PI) * rx, down + Math.sin(t * 2 * Math.PI) * ry)));
    ctx.fillStyle = color;
    ctx.fill();
  };
  const arc = (x, down, half, rise, width) => line(ctx, steps(8, (t) => on(x + mix(-half, half, t), down - rise * (1 - (2 * t - 1) ** 2))), width, EDGE);
  const [happy, listening, thinking] = ["happy", "listening", "thinking"].map((name) => mood === name);
  const talking = level > 0.08 && !listening;
  const [ex, ey] = [lookX * 0.7, 15.6 + lookY * 0.6];
  for (const side of [-1, 1]) {
    const x = side * 5.6 + ex - 0.6;
    if (happy) arc(x, ey + 1, 2.6, 3.4, 1.9);
    else if (now % 3700 < 130) arc(x, ey, 2.4, -0.4, 1.7);
    else oval(x, ey, 1.9, listening ? 3.4 : 2.9, EDGE);
    const raised = thinking && side > 0 ? 2.2 : listening ? 1.4 : talking ? level * 1.6 : 0;
    if (!happy) line(ctx, steps(4, (t) => on(x + mix(-2.3, 2.3, t), ey - 5.4 - raised - Math.sin(t * Math.PI) * 0.9)), 1.1, EDGE);
  }
  if (happy || talking) {
    const open = happy ? 3 : 0.9 + level * 2.8;
    path([...steps(8, (t) => on(mix(-3.6, 3.6, t) - 0.6 + ex * 0.4, 21.4)), ...steps(8, (t) => on(mix(3.6, -3.6, t) - 0.6 + ex * 0.4, 21.4 + open * (1 - (2 * t - 1) ** 2) * 1.4))]);
    ctx.fillStyle = EDGE;
    ctx.fill();
    line(ctx, steps(4, (t) => on(mix(-3.6, 3.6, t) - 0.6 + ex * 0.4, 21.4)), 1.2, EDGE);
  } else if (listening) oval(-0.6 + ex * 0.4, 22.4, 1.4, 1.6, EDGE);
  else arc(-0.6 + ex * 0.4, 21.4, thinking ? 2.2 : 3.6, thinking ? 0.5 : -2.4, 1.5);
  ctx.restore();
}

/** From the end of a marker's tip to its barrel. */
const TIP = 10;
/** The marker's tip, with its end at 0,0: wide and slanted to highlight, or a point to underline and circle. */
function drawTip(ctx, { color, isWide }, turn, shown) {
  const shape = (points, fill) => {
    ctx.beginPath();
    for (const [x, y] of points) ctx.lineTo(x, y);
    ctx.closePath();
    Object.assign(ctx, { fillStyle: fill, strokeStyle: EDGE, lineWidth: 1.5, lineJoin: "round" });
    ctx.stroke();
    ctx.fill();
  };
  ctx.save();
  ctx.rotate(turn * TURN);
  ctx.scale(shown, shown);
  shape(isWide ? [[-3.2, -1.4], [3.2, 1.6], [3.2, 6], [-3.2, 6]] : [[0, 0], [2, 6], [-2, 6]], color);
  shape([[-3.8, 5], [3.8, 5], [5.3, TIP + 1], [-5.3, TIP + 1]], "#e8ebf6");
  ctx.restore();
}

/** Side of the square it is drawn in, and where its hips are in it when it stands. The square moves with it. */
const STAGE = 220;
const HIPS = { x: 31, y: 52 };
const LEG = FEET.y - HIPS.y;

/** The character. The place it is given is its hips when it stands, its nose when it is a plane and its tip when it is a marker. */
function drawPen(canvas) {
  const ctx = canvas.getContext("2d");
  const ease0 = (parts) => Object.fromEntries(Object.entries(parts).map(([part, at]) => [part, { at, pace: 0 }]));
  let muscles = ease0({ ...gesture("idle", 0, 0, 1), ...bearing("idle", 0, 0) });
  let shown = 0;
  let steps = 0;

  return ({ x, y, size, fold, roll = 0, nib, ground, heading, flutter = 0 }, mood, level, now, { motion, calm, isWaiting }) => {
    const ms = calm ? 1e4 : clamp(now - shown, 0, 64);
    shown = now;
    const time = calm ? 0 : now;
    const next = { ...gesture(mood, level, time, 1, isWaiting && !calm), ...bearing(mood, level, time, isWaiting && !calm) };
    // A whole turn ends where it began, so it never has to unwind.
    muscles.yaw = { ...muscles.yaw, at: muscles.yaw.at - 360 * Math.round((muscles.yaw.at - next.yaw) / 360) };
    muscles = Object.fromEntries(Object.entries(next).map(([part, to]) => [part, follow(muscles[part], to, ms, part === "lift" || part === "yaw" ? 0.022 : 0.013)]));
    const at = Object.fromEntries(Object.entries(muscles).map(([part, { at: value }]) => [part, value]));
    const loose = 1 - fold;
    steps += Math.abs(muscles.shift.pace) * ms * 1.6;

    const ratio = Math.min(3, devicePixelRatio || 1);
    if (canvas.width !== STAGE * ratio) canvas.width = canvas.height = STAGE * ratio;
    const [left, top] = [Math.floor(x - STAGE / 2), Math.floor(y - STAGE / 2)];
    style(canvas, "transform", `translate(${left}px, ${top}px)`);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, STAGE, STAGE);
    ctx.translate(x - left, y - top);
    ctx.scale(size, size);

    // A plane banks so that its wings are always seen from above, whichever way it goes.
    const bank = -42 * Math.sin(heading * TURN) * (1 - roll);
    const look = {
      fold, roll, now: time, yaw: at.yaw * loose + bank * fold, twist: at.twist, curl: at.curl, wave: calm ? 0 : 0.9 + motion.speed * 3 + flutter * 3,
      bow: at.bow + (calm ? 0 : motion.stretch * -160), turn: heading + (at.roll + at.tilt + at.head * 0.5 + motion.swing * 0.8) * loose,
    };
    const nose = seePaper(0, mix(-H / 2, H / 2, fold), look);
    const grip = [nose[0] + TIP * roll * Math.sin(heading * TURN), nose[1] - TIP * roll * Math.cos(heading * TURN)];
    const lift = -at.lift * ground;
    const moved = at.shift * ground;
    const see = (u, v) => { const [px, py, pz] = seePaper(u, v, look); return [px - grip[0] + moved, py - grip[1] + lift, pz]; };

    // Its shadow: under its feet, or on the page below the plane.
    const flying = fold * 0.16;
    const dark = Math.max(flying, ground * 0.2 * (1 - at.lift / 26));
    if (dark > 0.01) {
      const [sx, sy] = fold > 0.5 ? [-14 * Math.sin(heading * TURN), 15 + 12 * Math.cos(heading * TURN)] : [moved, LEG];
      ctx.beginPath();
      ctx.ellipse(sx, sy, fold > 0.5 ? 15 : 14 - at.lift * 0.3, 2.6, 0, 0, 7);
      ctx.fillStyle = `rgba(28,34,80,${dark})`;
      ctx.fill();
    }

    const limbs = 1 - phase(fold, 0, 0.3);
    if (limbs > 0.02) for (const side of [-1, 1]) {
      const hip = see(side * 6, -H / 2 + 1);
      // One foot at a time leaves the ground as it steps, and both do as it jumps or floats down.
      const pace = Math.sin(steps + (side > 0 ? 0 : Math.PI)) * clamp(Math.abs(muscles.shift.pace) * 260, 0, 1);
      const air = clamp(at.lift / 8, 0, 1) * ground + (1 - ground);
      const foot = [mix(side * 7.5 + moved * 0.6, hip[0] + side * 3 - motion.swing * 0.5, air), LEG - 1.5 - Math.max(0, pace) * 4 + lift * 0.75 - air * 2];
      const tip = [mix(hip[0], foot[0], limbs), mix(hip[1], foot[1], limbs)];
      const knee = [(hip[0] + tip[0]) / 2 + side * (1.5 + Math.max(0, pace) * 3 + air * 3), (hip[1] + tip[1]) / 2];
      bent(ctx, hip, knee, tip, 2.1, EDGE);
      line(ctx, [tip, [tip[0] + side * 3.6 * limbs, tip[1] + 0.4]], 3, EDGE);
    }

    const arms = [[1, at.handX, at.handY, at.elbowX, at.elbowY, at.aim, at.index, at.fingers], [-1, at.leftX, at.leftY, at.leftElbowX, at.leftElbowY, at.leftAim, at.leftIndex, at.leftFingers]];
    const around = Math.cos(at.yaw * TURN);
    const drawArms = (inFront) => {
      if (limbs <= 0.02 || (around > -0.1) !== inFront) return;
      for (const [side, hx, hy, ex, ey, aim, index, fingers] of arms) {
        const shoulder = see(side * (W - 0.6), 1);
        // Turned away, the arms go round with the body.
        const swingX = (px) => (px - HIPS.x) * mix(1, around, clamp(at.lift / 4, 0, 1)) + moved;
        const rise = lift + (shoulder[1] - lift + H / 2) * 0.5;
        const hand = [mix(shoulder[0], swingX(hx), limbs), mix(shoulder[1], hy - HIPS.y + rise, limbs)];
        const elbow = [mix(shoulder[0], swingX(ex), limbs), mix(shoulder[1], ey - HIPS.y + rise, limbs)];
        bent(ctx, shoulder, elbow, hand, 4, EDGE);
        if (limbs > 0.4) drawHand(ctx, { x: hand[0], y: hand[1], aim, index, fingers }, side);
        bent(ctx, shoulder, elbow, hand, 2.1, "#fff");
      }
    };
    drawArms(false);

    if (roll > 0.2 && nib) drawTip(ctx, nib, heading, roll);
    const points = DOWN.flatMap((down) => ACROSS.map((across) => see(across, H / 2 - down)));
    const faces = FACES.map(({ corners, isLine, rim }) => {
      const [a, b] = corners.map((i) => points[i]);
      const last = points[corners.at(-1)];
      const [p, q] = [[b[0] - a[0], b[1] - a[1], b[2] - a[2]], [last[0] - a[0], last[1] - a[1], last[2] - a[2]]];
      const normal = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
      const isFront = normal[2] > 0;
      const long = Math.hypot(...normal) || 1;
      const lit = normal.reduce((sum, n, i) => sum + (n / long) * LIGHT[i], 0) * (isFront ? 1 : -1);
      return { corners, rim, z: corners.reduce((sum, i) => sum + points[i][2], 0) / corners.length, color: shade(isFront ? (isLine ? LINE : FRONT) : UNDER, clamp(0.5 + lit * 0.6, 0, 1)) };
    }).sort((one, two) => one.z - two.z);
    const trace = (corners) => {
      ctx.beginPath();
      corners.forEach((i, n) => (n ? ctx.lineTo(points[i][0], points[i][1]) : ctx.moveTo(points[i][0], points[i][1])));
      ctx.closePath();
    };
    // An ink edge round the whole shape, then the paper over it.
    Object.assign(ctx, { lineJoin: "round", lineCap: "round", strokeStyle: EDGE, lineWidth: 2.8 });
    for (const { corners } of faces) { trace(corners); ctx.stroke(); }
    for (const { corners, rim, color } of faces) {
      trace(corners);
      Object.assign(ctx, { fillStyle: color, strokeStyle: color, lineWidth: 0.4 });
      ctx.fill();
      ctx.stroke();
      for (const [from, to] of rim) line(ctx, [points[from], points[to]], 0.9, EDGE);
    }
    drawFace(ctx, see, look, { mood, level, now: calm ? 1000 : now, lookX: at.lookX, lookY: at.lookY });
    drawArms(true);
  };
}

// Yaani's pen: a small sheet of paper, the contract itself, on your side. It explains, folds into a paper plane to fly to the exact words, rolls into a marker to mark them, and floats down beside a short note.
// Used on the website that shows the terms (by v1.js) and inside the widget when the terms are not on screen.
// It only draws on top of the page. It never changes the page's HTML and never takes a click.



const SVG = "http://www.w3.org/2000/svg";
const YELLOW = "#ffe03d";
const GOOD = "#0b6b46";
/** Folding and flying to the words, and floating back down. */
const GLIDE = 900;
/** Drawing a circle or a tick. */
const MARK = 640;
/** The note appears as soon as the words are marked, and the paper floats down onto it. */
const NOTE = 380;
const PARK = 1050;
/** The way a marker points while it is held, clockwise from up: its tip is at the lower left. */
const HELD = 214;
/** Its size on the page: 60px tall, about two and a half lines of text. */
const SIZE = 0.86;
/** As a plane or a marker. */
const FLYING_SIZE = 0.95;
/** Space between the words and the note, where the arrow goes. */
const GAP = 30;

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

/** More words than this are a sentence, not an amount. */
const FEW_WORDS = 4;
/** Each place gets the one mark it needs: a sentence is highlighted, an amount is underlined or circled, and an answer is ticked. */
function wayOf(mark, words, lineCount) {
  if (mark === "tick" || (mark === "circle" && lineCount === 1)) return mark;
  return words.trim().split(/\s+/).length > FEW_WORDS ? "highlight" : "underline";
}
/** The tip it marks with. */
const NIBS = { highlight: { color: YELLOW, isWide: true }, underline: { color: INK }, circle: { color: INK }, tick: { color: GOOD } };
const wayOn = ({ mark, range }, lines) => wayOf(mark, range.toString(), lines.length);
function strokesOf({ isTight }, way, lines) {
  if (way === "tick") return [tickAt(lines.at(-1), isTight)];
  return way === "circle" ? [circle(lines[0])] : lines.map(way === "highlight" ? sweep : underline);
}
const widthOf = ({ way, isTight }, { top, bottom }) => (way === "highlight" ? r((bottom - top) * 0.86) : way !== "tick" ? 2.4 : isTight ? 3.2 : 4.5);
/** When each of its strokes is drawn. */
function strokeTimes(way, lines) {
  if (way === "circle" || way === "tick") return timesOf([MARK], 1, MARK);
  return timesOf(lines.map(({ left, right }) => right - left), way === "highlight" ? 2.6 : 6, 1700);
}
/** Time to lift the marker from the end of one stroke to the start of the next. */
const BACK = 340;
/**
 * When each stroke is drawn, in milliseconds: long lines take longer than short ones, and all of them together take at most `most`.
 * `from` is when the marker leaves the stroke before, and it draws from `start` to `end`.
 */
function timesOf(lengths, pace, most) {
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
    return { ...point, group, strokes: [], done: 0 };
  }

  /** The place `done` of the way along a stroke. */
  function pointOn(d, done) {
    set(probe, "d", d);
    const { x, y } = probe.getPointAtLength(probe.getTotalLength() * done);
    return { x, y };
  }
  /** From the end of one stroke to the start of the next: lifted off the page, as a hand does it. */
  const lifted = (from, to, t) => curve(from, { x: from.x, y: from.y - 26 }, { x: to.x, y: to.y - 26 }, to, ease(t));
  /** Where the tip is while it draws these strokes one after another. */
  function tipOn(strokes, times, done) {
    const spent = done * times.at(-1).end;
    const i = Math.max(0, times.findLastIndex(({ from }) => spent >= from));
    const { from, start } = times[i];
    if (spent < start) return lifted(pointOn(strokes[i - 1], 1), pointOn(strokes[i], 0), (spent - from) / (start - from));
    return pointOn(strokes[i], drawn(times, done, times[i]));
  }

  function drawMark(mark, lines) {
    const { group, strokes } = mark;
    const way = wayOn(mark, lines);
    const times = strokeTimes(way, lines);
    const wanted = strokesOf(mark, way, lines);
    while (strokes.length < wanted.length) strokes.push(element("path", { fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round", pathLength: 1 }, group));
    while (strokes.length > wanted.length) strokes.pop().remove();
    wanted.forEach((d, i) => {
      const stroke = strokes[i];
      const done = drawn(times, mark.done, times[i]);
      set(stroke, "d", d);
      set(stroke, "stroke", NIBS[way].color);
      set(stroke, "stroke-width", String(widthOf({ way, isTight: mark.isTight }, lines[i] ?? lines[0])));
      set(stroke, "stroke-linecap", way === "highlight" ? "butt" : "round");
      // pathLength 1 with a gap of 2 hides the part that is not drawn yet.
      set(stroke, "stroke-dasharray", `${r(done * 1000) / 1000} 2`);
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
  /** Swoops away, opens, and rocks down like a falling sheet until it stands at `to`. A marker just unrolls, unless it has far to go. */
  function land(from, to, t) {
    const far = Math.hypot(to.x - from.x, to.y - from.y);
    // A few steps away it only hops.
    if (from.fold < 0.5 && far < 50) return { ...to, x: mix(from.x, to.x, ease(t)), y: mix(from.y, to.y, ease(t)) - Math.sin(t * Math.PI) * 12, size: mix(from.size, to.size, ease(t)), fold: 0, ground: t === 1 ? 1 : 0 };
    const path = curve(from, { x: from.x + 62, y: from.y - 34 }, { x: to.x + 10, y: to.y - 74 }, to, settle(t));
    const loose = Math.sin(clamp((t - 0.4) / 0.6, 0, 1) * Math.PI);
    const isMarker = from.roll > 0.5;
    const unrolled = 1 - phase(t, 0, 0.42);
    const shape = isMarker && far < 260 ? { fold: unrolled, roll: unrolled } : { fold: planeAt("land", t, from.fold), roll: isMarker ? 1 - phase(t, 0, 0.22) : 0 };
    return { x: path.x + Math.sin(t * 13) * 13 * loose, y: path.y, size: mix(from.size, to.size, ease(t)), ...shape, ground: phase(t, 0.94, 1), flutter: loose, rock: Math.cos(t * 13) * 20 * loose };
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
      const part = (from, ms) => (speed ? clamp((spent - from) / ms, 0, 1) : 1);
      const inView = lines.length > 0 && lines[0].top > area.top - 4 && lines.at(-1).bottom < area.bottom + 4;
      if (lines.length > 0) {
        const way = wayOn(now, lines);
        const times = strokeTimes(way, lines);
        const marked = GLIDE + times.at(-1).end;
        now.done = part(GLIDE, times.at(-1).end);
        const parked = part(marked, PARK);
        const end = lines.at(-1);
        const glide = part(0, GLIDE);
        const tip = tipOn(strokesOf(now, way, lines), times, now.done);
        const start = now.from;
        at = { ...tip, size: FLYING_SIZE, fold: 1, roll: 1, nib: NIBS[way], opacity: 1, ground: 0 };
        if (glide < 1) {
          const path = curve(start, { x: start.x + 6, y: start.y - 64 }, { x: tip.x - 84, y: tip.y - 30 }, tip, setOff(glide));
          at = { ...at, ...path, size: mix(start.size, FLYING_SIZE, ease(glide)), fold: planeAt("off", glide, start.fold), roll: phase(glide, 0.68, 1), ground: start.ground * (1 - phase(glide, 0, 0.2)) };
        }
        if (!isTick && now.note) {
          const spot = placeCard(lines);
          cardShown = ease(part(marked, NOTE));
          style(card, "transform", `translate(${r(spot.x)}px, ${r(spot.y + (1 - cardShown) * 8)}px)`);
          drawArrow(spot, ease(part(marked + NOTE * 0.6, NOTE)));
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
      else if (at.roll > 0.3) heading = steer(heading, HELD + motion.swing * 0.5, ms);
      else if (at.fold < 0.45) heading = steer(heading, at.rock ?? 0, ms);
      else if (Math.hypot(dx, dy) / ms > 0.03) {
        const to = Math.atan2(dx, -dy) / TURN;
        heading = steer(heading, to + 16 * Math.sin(to * TURN), ms);
      }
      const isGliding = visible && !calm.matches && at.fold > 0.6 && !(at.roll > 0.1);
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
    if (now) now.done = 1;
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
      now.done = 1;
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
return { createPen };
})();
