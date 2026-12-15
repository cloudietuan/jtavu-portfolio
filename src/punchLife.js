// Punch's secondary animation: the small things an animator layers over the
// key drawings so he reads as alive. Pure and frame-rate independent, so it can
// be tested without a browser. PunchSprite.jsx feeds it once per frame and
// turns the result into one transform on his rig (pinned at feet or hands).
//
// - Squash and stretch, restrained (never more than ~8%), volume-preserving.
// - Anticipation (crouch squashes), stretch in the air, a landing squash that
//   overshoots and settles (follow-through), driven by an underdamped spring.
// - Breathing while he holds a pose; slower and deeper asleep.
// - Overlapping action: he leans after the page when it scrolls and catches
//   up late, so his body drags behind the motion and then settles.
// - He leans a little toward the cursor when it comes near, with slow in/out.
// - Idle variety: an occasional weight shift from foot to foot.

export const IDLE_FRAMES = new Set(['stand', 'stand-blink', 'sit-hug', 'sit-ledge', 'sit-look-down', 'sit-scratch', 'plush-hug', 'plush-read', 'plush-peek', 'plush-pout', 'plush-sleep', 'front', 'look-up', 'look-back', 'crouch-look']);
const SLEEP_FRAMES = new Set(['plush-sleep']);
// Held shape per drawing: [stretch] where <0 squashes, >0 stretches.
const SHAPE = { 'leap-crouch': -0.07, 'crouch-peek': -0.03, crouch: -0.04, 'leap-air': 0.06, rise: 0.025, 'swing-fwd': 0.03, 'swing-back': 0.03, 'hang-one': 0.02 };
// A kick to the spring when a drawing starts (landing hits, take-off pops).
const KICK = { land: -1.5, 'leap-air': 1.1, 'leap-crouch': -0.6, 'sit-hug': -0.35, 'sit-ledge': -0.45 };

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const easeInOut = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

export function createLife(seed = Math.random) {
  return { s: 0, v: 0, lean: 0, leanV: 0, t: 0, frame: '', shiftAt: 4 + seed() * 5, shiftFrom: 0, shiftTo: 0, shiftStart: -1, rand: seed };
}

// Critically damped (zeta=1) or bouncy (zeta<1) spring step, semi-implicit Euler, sub-stepped.
function spring(x, v, target, k, zeta, dt) {
  const c = 2 * Math.sqrt(k) * zeta;
  const n = Math.max(1, Math.ceil(dt / (1 / 240)));
  const h = dt / n;
  for (let i = 0; i < n; i++) { v += (k * (target - x) - c * v) * h; x += v * h; }
  return [x, v];
}

/**
 * Advance one frame.
 * input: {frame, dt (s), still, cursor: {dx, dy} | null (px from his feet), scrollV (px/s), facing}
 * returns {sx, sy, rot} (rot in degrees, screen space; caller handles mirroring)
 */
export function stepLife(st, input) {
  const dt = clamp(input.dt || 0, 0, 0.05);
  st.t += dt;
  const frame = input.frame || 'stand';
  if (input.still) { st.s = 0; st.v = 0; st.lean = 0; st.leanV = 0; st.frame = frame; return { sx: 1, sy: 1, rot: 0 }; }
  if (frame !== st.frame) { st.v += KICK[frame] || 0; st.frame = frame; }
  const held = SHAPE[frame] || 0;
  // Underdamped: a landing squashes, overshoots into a slight stretch and settles.
  [st.s, st.v] = spring(st.s, st.v, held, 320, 0.42, dt);
  st.s = clamp(st.s, -0.09, 0.08);

  const idle = IDLE_FRAMES.has(frame);
  const asleep = SLEEP_FRAMES.has(frame);
  // Breathing: chest rises (stretch) on the in-breath. Only when holding a pose.
  const breath = idle ? (asleep ? 0.016 * Math.sin((st.t * 2 * Math.PI) / 4.6) : 0.009 * Math.sin((st.t * 2 * Math.PI) / 3.3)) : 0;
  const s = st.s + breath;
  const sy = 1 + s, sx = 1 / Math.sqrt(sy);// keep his volume

  // Lean target: drag behind scrolling (overlapping action), toward a near cursor, plus weight shift.
  let target = 0;
  const sv = clamp((input.scrollV || 0) / 1800, -1, 1);
  target += sv * 4;// page goes up, his head lags down-side: a few degrees at most
  const c = input.cursor;
  if (idle && !asleep && c) {
    const d = Math.hypot(c.dx, c.dy);
    if (d < 460 && d > 8) target += clamp(c.dx / 220, -1, 1) * 2.4 * easeInOut(1 - d / 460);
  }
  if (idle && !asleep) {
    if (st.shiftStart < 0 && st.t >= st.shiftAt) { st.shiftStart = st.t; st.shiftFrom = st.shiftTo; st.shiftTo = st.shiftTo ? 0 : (st.rand() < 0.5 ? -1 : 1) * (0.8 + st.rand() * 0.8); }
    if (st.shiftStart >= 0) {
      const k = (st.t - st.shiftStart) / 1.3;
      if (k >= 1) { st.shiftStart = -1; st.shiftAt = st.t + 3.5 + st.rand() * 6; }
      target += st.shiftFrom + (st.shiftTo - st.shiftFrom) * easeInOut(k);
    } else target += st.shiftTo;
  } else if (st.shiftTo) { st.shiftTo = 0; st.shiftStart = -1; }
  [st.lean, st.leanV] = spring(st.lean, st.leanV, clamp(target, -6, 6), 40, 0.75, dt);
  return { sx: +sx.toFixed(4), sy: +sy.toFixed(4), rot: +st.lean.toFixed(2) };
}
