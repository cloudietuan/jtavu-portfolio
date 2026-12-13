// Punch's poses. Pure: angles in degrees, offsets in rig units, no DOM.
// The pose functions are ported from the monkey-tribute companion (sit, walk cycle,
// hug, glance, carried, fall, shake, flip, happy, wave, groom, sleep, stretch).
//
// The behaviour engine still speaks the vocabulary of the old sprite sheets: a
// walk frame (0 to 7), a standing pose with a head tilt and tail wag, a "wake"
// sheet frame (0 to 15: asleep, lying, play bow, crouch, sitting), or an action
// (swing, ladder, camera, portal, bow). spritePose() turns each of those into a
// Punch pose, so every behaviour keeps working with the new character.

import { bowJoints } from './punchBow.js';

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, Number.isFinite(v) ? v : 0));
export const lerp = (a, b, t) => a + (b - a) * t;
export const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

export function sitPose() {
  return { legFront: -82, legBack: -74, bob: 20, armFront: -18, armBack: -10, lean: -4 };
}
export function standPose(head = 0, tail = 0, time = 0) {
  return { head: clamp(head, -12, 12) * 1.6, tail: clamp(tail, -18, 18) * 1.6 + Math.sin(time * 1.4) * 6, armFront: -6, armBack: 4, bob: Math.sin(time * 2) * 0.6 };
}
/** One stride per 2π of phase. */
export function walkPose(phase) {
  return {
    legFront: Math.sin(phase) * 26, legBack: -Math.sin(phase) * 26,
    armFront: -Math.sin(phase) * 16, armBack: Math.sin(phase) * 16,
    bob: -Math.abs(Math.cos(phase)) * 2.2, lean: 4,
  };
}
/** Curls into the plush for comfort: eyes soft, a slow rock. `still` drops the rock. */
export function hugPose(time = 0, { still = false, drowsy = false } = {}) {
  const sway = still ? 0 : Math.sin(time * 1.3);
  return { ...sitPose(), lean: 10 + sway * 2, armFront: -62 + sway * 3, armBack: -54, head: 16 + sway * 2, eyesOpen: drowsy ? 0 : 0.5, smile: true, legFront: -70, plush: 'hug' };
}
/** Sits facing away from the plush, turning back to check on it. `back` is 0..1. */
export function glancePose(back = 0) {
  return { ...sitPose(), head: back > 0.5 ? 8 : -10, eyesOpen: 1 };
}
/** Held under the arms: legs and tail dangle and swing with the motion. */
export function danglePose(swing = 0, time = 0) {
  const sw = clamp(swing, -22, 22);
  return {
    armFront: -165, armBack: -158, legFront: 8 + sw * 0.6 + Math.sin(time * 5) * 4,
    legBack: 14 + sw * 0.8 + Math.sin(time * 5 + 1) * 4, tail: 40 + sw, lean: sw * 0.5,
    bob: 0, squash: -0.05, head: -6,
  };
}
export function fallPose() {
  return { armFront: -140, armBack: -130, legFront: -10, legBack: 10, tail: 30, squash: -0.06 };
}
/** Lands, steadies and gives a little shake. k is 0..1 through the shake. */
export function shakePose(t, k) {
  return { ...sitPose(), head: Math.sin(t * 30) * 10 * (1 - k), tail: Math.sin(t * 20) * 20 };
}
/** A little backflip in place: crouch, spring, a full turn backwards, land. k is 0..1. */
export function flipPose(k) {
  const air = clamp((k - 0.15) / 0.75, 0, 1);
  const b = Math.sin(air * Math.PI);
  return {
    bob: -b * 46, lean: -360 * easeInOut(air),
    squash: k < 0.15 ? 0.14 : (air >= 1 ? 0.12 : -0.05),
    legFront: air > 0 && air < 1 ? -60 : 0, legBack: air > 0 && air < 1 ? -50 : 0,
    armFront: -150 * b, armBack: -140 * b, smile: true, tail: 40 * b, raw: true,
  };
}
export function happyPose(k) {
  const b = Math.sin(clamp(k, 0, 1) * Math.PI);
  return { bob: -b * 22, squash: -0.07 * b, armFront: -140, armBack: -130, smile: true };
}
export function wavePose(t) {
  return { armFront: -158 + Math.sin(t * 9) * 16, smile: true, head: -6 };
}
export function groomPose(t) {
  return { ...sitPose(), armFront: -150 + Math.sin(t * 14) * 7, head: 14, eyesOpen: 0.45 };
}
export function sleepPose(time) {
  const br = Math.sin(time * 1.6);
  return { ...sitPose(), head: 22, headDrop: 6, eyesOpen: 0, armFront: 20, armBack: 20, squash: 0.03 + br * 0.015, tail: 50 };
}
export function stretchPose(k) {
  const b = Math.sin(clamp(k, 0, 1) * Math.PI);
  return { armFront: -170 * b, armBack: -165 * b, squash: -0.08 * b, eyesOpen: 1 - b * 0.8, head: -10 * b };
}
/** Gathering himself before a jump, or absorbing a landing. */
export function crouchPose(depth = 1) {
  const d = clamp(depth, 0, 1);
  return { legFront: -40 * d, legBack: -34 * d, bob: 9 * d, armFront: -30 * d, armBack: -20 * d, squash: 0.08 * d, lean: 6 * d };
}
/** Hand over hand. progress drives the climb; a fixed progress is one arm up (a wave beat). */
export function climbPose(progress = 0) {
  const s = Math.sin(progress * Math.PI * 8);
  return { armFront: -150 + 28 * s, armBack: -150 - 28 * s, legFront: -30 - 18 * s, legBack: -30 + 18 * s, tail: 20, head: -8 };
}
/** Holding the camera up to his face. */
export function cameraPose() {
  return { armFront: -96, armBack: -84, head: -4, legFront: 4, legBack: -4 };
}
/** Forward stretch, front low and rump up (the old play bow). */
export function lowStretchPose() {
  return { lean: 26, armFront: -100, armBack: -94, legBack: -12, legFront: -6, head: -22, bob: 6, tail: 30 };
}
/** Lounging, curled low. */
export function lyingPose(head = 0, eyes = 1, smile = false) {
  return { ...sitPose(), lean: 14, head: 18 + head, headDrop: 3, armFront: -50, armBack: -40, legFront: -75, eyesOpen: eyes, smile };
}
/** Bowing with one hand presenting, timed by the existing bow joints. */
export function bowPose(progress) {
  const j = bowJoints(progress);
  return { lean: j.waist * 1.2, head: j.head, armFront: -40 - 70 * j.arm, armBack: 30 * j.arm, smile: j.arm > 0.4 };
}

// Old wake-sheet frames, by index. 0 to 2 are asleep; the rest are awake poses.
export const WAKE_POSE = Object.freeze({
  asleep: [0, 1, 2], lieWink: 3, lieLook: 4, lieAlert: 5, playBow: 6, crouch: 7, sitLow: 8, sitUp: 9,
});
export function wakeFramePose(frame, time = 0) {
  switch (frame) {
    case 0: return { ...sleepPose(time), sleep: true };
    case 1: return { ...sleepPose(time), eyesOpen: 0.15, sleep: true };
    case 2: return { ...sleepPose(time), eyesOpen: 0.35, head: 14, headDrop: 3, sleep: true };
    case 3: return { ...lyingPose(0, 0.5, true), lying: true };
    case 4: return { ...lyingPose(-8, 1), lying: true };
    case 5: return { ...lyingPose(-14, 1), lying: true };
    case 6: return lowStretchPose();
    case 7: return crouchPose(1);
    case 8: return { ...sitPose(), head: 10, sitting: true };
    case 9: return { legFront: -55, legBack: -50, bob: 12, armFront: -14, armBack: -8, lean: -2, sitting: true };
    case 11: case 15: return { ...sitPose(), head: frame === 15 ? -4 : 0, smile: true, sitting: true };
    case 13: return { ...sitPose(), head: -8, sitting: true };
    case 14: return { ...sitPose(), head: 6, armFront: -30, sitting: true };
    default: return { ...sitPose(), sitting: true };
  }
}

// Punch's own moves, named by routines and the companion.
export const MOVES = Object.freeze(['hug', 'glance', 'flip', 'groom', 'happy', 'wave', 'stretch', 'shake', 'dangle', 'fall']);
export function movePose(move, progress = 0, time = 0, opts = {}) {
  switch (move) {
    case 'hug': return hugPose(time, opts);
    case 'glance': return glancePose(progress);
    case 'flip': return flipPose(progress);
    case 'groom': return groomPose(time);
    case 'happy': return happyPose(progress);
    case 'wave': return wavePose(time);
    case 'stretch': return stretchPose(progress);
    case 'shake': return shakePose(time, progress);
    case 'dangle': return danglePose(opts.swing || 0, time);
    case 'fall': return fallPose();
    default: return null;
  }
}

/**
 * The Punch pose for what the engine asks to draw.
 * input: {frame, walking, standing, standingFrame, action, actionProgress, head, tail,
 *   move, moveProgress, dragging, swing, sleeping, calm, withPlush, carrying}
 * time: seconds, for breathing, rocking and waving.
 * Returns a pose; pose.plush is 'hug', 'tote' or undefined.
 */
export function spritePose(input = {}, time = 0) {
  const i = input;
  let p;
  let kind = 'other';
  if (i.dragging) { p = danglePose(i.swing || 0, time); kind = 'air'; }
  else if (i.calm) { p = hugPose(time, { still: true }); kind = 'hug'; }
  else if (i.sleeping) { p = { ...sleepPose(time) }; kind = 'sleep'; }
  else if (i.move && MOVES.includes(i.move)) {
    p = movePose(i.move, i.moveProgress || 0, time, { swing: i.swing });
    kind = i.move === 'hug' ? 'hug' : ['flip', 'dangle', 'fall'].includes(i.move) ? 'air' : 'other';
  } else if (i.action === 'swing') { p = fallPose(); kind = 'air'; }
  else if (i.action === 'ladder') p = climbPose(i.actionProgress || 0);
  else if (i.action === 'camera') p = cameraPose();
  else if (i.action === 'portal') p = crouchPose(1);
  else if (i.action === 'bow') p = bowPose(i.actionProgress || 0);
  else if (i.walking) p = walkPose(((i.frame || 0) / 8) * Math.PI * 2);
  else if (i.standing) {
    const f = i.standingFrame ?? 2;
    p = f === 2 ? standPose(i.head, i.tail, time) : walkPose((f / 8) * Math.PI * 2);
  } else {
    p = wakeFramePose(i.frame ?? 0, time);
    if (p.sleep) kind = 'sleep';
    else if (p.lying || p.sitting) kind = 'rest';
  }
  p = { eyesOpen: 1, ...p };
  // Where his plush is when he has it with him.
  if (i.calm || kind === 'hug') p.plush = 'hug';
  else if (i.withPlush || i.carrying) {
    if (kind === 'sleep' || kind === 'rest') { Object.assign(p, hugPose(time, { still: true, drowsy: kind === 'sleep' }), kind === 'sleep' ? { eyesOpen: p.eyesOpen } : {}); p.plush = 'hug'; }
    else {
      p.plush = 'tote';
      // One arm stays wrapped round the plush, whatever the rest of him does.
      if (kind !== 'air') p.armFront = clamp(p.armFront ?? 0, -40, -18);
    }
  }
  return p;
}

// Angles that ease toward their target each frame, so changes never snap.
export const SMOOTHED = Object.freeze(['legFront', 'legBack', 'armFront', 'armBack', 'head', 'tail', 'bob', 'lean', 'squash', 'headDrop', 'eyesOpen']);
/** Ease `prev` toward `next`. `rate` is the per-frame share at 60 fps; dt in seconds. */
export function smoothPose(prev, next, dt = 1 / 60, rate = 0.2) {
  if (!prev) return { ...next };
  const k = 1 - Math.pow(1 - rate, clamp(dt, 0, 0.1) * 60);
  const out = { ...next };
  for (const key of SMOOTHED) {
    if (next.raw && key === 'lean') continue; // the backflip turns exactly
    const target = next[key] ?? (key === 'eyesOpen' ? 1 : 0);
    let cur = prev[key] ?? target;
    if (key === 'lean' && Math.abs(cur) > 180) cur = ((cur % 360) + 540) % 360 - 180; // after a full turn, carry on from upright
    out[key] = key === 'eyesOpen' && target < cur ? target : lerp(cur, target, k); // blinks close at once
  }
  return out;
}
