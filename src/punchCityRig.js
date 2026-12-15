// Punch as a layered rig: tail, legs, arms, body, plush, head (ears, face,
// eyes, mouth, tuft) as separate parts. This module is pure (no DOM): it turns
// "what is he doing" into joint angles, eases every joint with a spring so
// moves slow in and out and overlap, and turns the result into SVG transforms.
// PunchRig.jsx draws it; the old hand-drawn frames (PunchSprite) stay as the
// fallback. Palette and proportions are sampled from public/assets/punch/frames
// (stand.webp): a big round head about 55% of his height, peach face mask,
// pink inner ears and cheeks, curled tail, short limbs, orange plush.
//
// Coordinates: box units, the box is 100 x 100 with his feet at (0, 0), the
// bottom centre (the same foot anchor the city has always used). Facing right.
// Angles for limbs are "forward degrees": 0 hangs straight down, + swings the
// limb forward (toward the way he faces).

export const PALETTE = Object.freeze({
  fur: '#c98760', furShade: '#b07250', face: '#f7d6b4', cheek: '#ffb39d', earIn: '#feac8f',
  eye: '#270c0a', line: '#2d0a04', paw: '#feddbd', plush: '#fc9851', plushShade: '#e07a35', plushFace: '#fdd9ac', shine: '#ffffff',
});
export const GEO = Object.freeze({
  hipY: -16, hipF: 4, hipB: -4, legLen: 12,
  shoulderY: -35, shF: 4, shB: -5, armLen: 15,
  headX: 3, headY: -62, headRx: 28, headRy: 25,
  tailBase: [-11, -20], tailLen: [9, 8, 7, 5, 3.5], tailRest: [160, 220, 280, 345, 60],
  com: [0, -38],
});
// Hanging from the rope by the front hand: arm reach and stretch.
export const HANG_ARM = 125, HANG_STRETCH = 2;

const RAD = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
export const easeInOut = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const bump = (t) => Math.sin(clamp(t, 0, 1) * Math.PI);

/** Where a limb ends, from its joint, forward angle and stretch. */
export function limbEnd(jx, jy, fwd, len, stretch = 1) {
  return { x: jx + Math.sin(fwd * RAD) * len * stretch, y: jy + Math.cos(fwd * RAD) * len * stretch };
}
/** The front hand when he hangs from the rope (body coordinates, before the hang tilt). */
export const HAND = limbEnd(GEO.shF, GEO.shoulderY, HANG_ARM, GEO.armLen, HANG_STRETCH);
/** Rotation that would put his centre of mass straight under the hand; the
 * cartoon hang uses 60% of it so he reads as hanging, not lying on his side. */
export const HANG_TILT = 0.6 * Math.atan2(GEO.com[0] - HAND.x, GEO.com[1] - HAND.y) / RAD;
/** How much of the rope's angle his body follows (the rest is drag). */
export const ROPE_FOLLOW = 0.5;
/** How far his feet hang below his hand, in box sizes (the route's rope reach). */
export const HANG_REACH = (() => {
  const x = -HAND.x, y = -HAND.y, t = HANG_TILT * RAD;
  return (x * Math.sin(t) + y * Math.cos(t)) / 100;
})();

// Spring stiffness and damping ratio per channel. Stiff for the walk so feet
// keep pace, softer for the head and much softer for the tail and ears so they
// overshoot and settle (follow-through).
const SPRING = {
  rootX: [260, 1], rootY: [420, .8], rot: [170, .7], sx: [320, .45], sy: [320, .45],
  legF: [900, .9], legB: [900, .9], legFs: [900, .9], legBs: [900, .9],
  armF: [520, .75], armB: [520, .75], armFs: [520, .8], armBs: [520, .8],
  headRot: [150, .55], headY: [260, .5], look: [180, .8], eyeY: [300, .8], mouth: [300, 1],
  earF: [300, .22], earB: [300, .22], facing: [900, .95],
  tail0: [90, .4], tail1: [70, .38], tail2: [55, .36], tail3: [45, .34], tail4: [40, .32],
};
export const CHANNELS = Object.freeze(Object.keys(SPRING));
const REST = { rootX: 0, rootY: 0, rot: 0, sx: 1, sy: 1, legF: 0, legB: 0, legFs: 1, legBs: 1, armF: 10, armB: 16, armFs: 1, armBs: 1, headRot: 0, headY: 0, look: 1, eyeY: 0, mouth: 0, earF: 0, earB: 0, facing: 1, tail0: 0, tail1: 0, tail2: 0, tail3: 0, tail4: 0 };

/** Frame names from the old sprite vocabulary, mapped onto rig actions. */
export function actionFromArt(art = 'stand') {
  if (/^walk-|^carry-/.test(art)) return 'walk';
  if (/^crawl-/.test(art)) return 'crawl';
  if (/^climb-/.test(art)) return 'climb';
  if (/^swing-|^hang-/.test(art)) return 'swing';
  if (art === 'plush-hug' || art === 'plush-sleep' || art === 'plush-read' || art === 'plush-peek' || art === 'plush-pout' || art === 'sit-ledge' || art === 'sit-look-down' || art === 'sit-scratch') return 'sit-hug';
  if (art === 'plush-wave' || art === 'plush-dance') return 'wave';
  if (art === 'plush-show') return 'point';
  if (art === 'crouch-peek' || art === 'crouch-look') return 'leap-crouch';
  if (art === 'stand-blink' || art === 'turn') return 'stand';
  return art;
}

/** The door-open action, timed from when he stops at a door (ms). */
export const DOOR = Object.freeze({ settle: 220, reach: 340, grip: 160, push: 520, release: 420 });
export function doorStage(since) {
  const marks = [['settle', DOOR.settle], ['reach', DOOR.reach], ['grip', DOOR.grip], ['push', DOOR.push], ['release', DOOR.release]];
  let at = 0;
  for (const [name, len] of marks) { if (since < at + len) return { name, k: clamp((since - at) / len, 0, 1) }; at += len; }
  return { name: 'done', k: 1 };
}
/** How far the door is open (0 shut, 1 open) at a time since he stopped. */
export function doorOpenAt(since) {
  const s = doorStage(since);
  if (s.name === 'push') return easeInOut(s.k);
  return s.name === 'release' || s.name === 'done' ? 1 : 0;
}
export const DOOR_TOTAL = Object.values(DOOR).reduce((a, b) => a + b, 0);

/** Arm angle and stretch that put a hand on a target (body coordinates). */
export function reachFor(jx, jy, tx, ty, len = GEO.armLen) {
  const dx = tx - jx, dy = ty - jy;
  return { fwd: Math.atan2(dx, dy) / RAD, stretch: clamp(Math.hypot(dx, dy) / len, .8, 1.35) };
}

export function createRig(seed = 1) {
  const cur = { ...REST }, vel = Object.fromEntries(CHANNELS.map((k) => [k, 0]));
  let s = seed >>> 0 || 1;
  const rand = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  return { cur, vel, rand, time: 0, phase: 0, blinkAt: 1.6 + rand() * 2, blinkUntil: -1, doubleBlink: false, flickAt: 2.5 + rand() * 4, lastAction: '', airborne: false, pin: 'feet', lastStep: 0, events: [] };
}

/**
 * What he should look like now, before springs. `input`:
 *   action  stand|walk|crawl|climb|swing|leap-crouch|leap-air|land|door|front|sit-hug|wave|point|look-up|look-back|yawn|rub-eye|rise|reach
 *   phase   walk/climb cycle position (cycles; optional, the rig keeps its own clock otherwise)
 *   speed   how hard he walks, 0..1.6 (1 is a normal walk)
 *   facing  1 right, -1 left
 *   vy      vertical speed (U/s, up positive) for the leap stretch
 *   rope    rope angle (deg, + when the hand is right of the pivot) and ropeVel (deg/s)
 *   since   ms since he stopped at a door; knob {x, y} in box units from his feet
 */
export function targets(rig, input) {
  const a = input.action || 'stand', t = rig.time, T = { ...REST, facing: input.facing < 0 ? -1 : 1 };
  const breath = Math.sin(t * Math.PI * 2 / 3.2);
  T.sy = 1 + .012 * breath; T.sx = 1 - .006 * breath;
  let drive = 6 * Math.sin(t * 1.3);// the tail's idle sway
  rig.pin = 'feet';
  const walk = (ph, m) => {
    const sn = Math.sin(ph * Math.PI * 2), cs = Math.cos(ph * Math.PI * 2);
    T.legF = 26 * m * sn; T.legB = -26 * m * sn;
    T.legFs = 1 - .22 * m * Math.max(0, cs); T.legBs = 1 - .22 * m * Math.max(0, -cs);
    T.armF = 12 - 32 * m * sn; T.armB = 18 + 8 * m * sn;
    T.rootY = -2.6 * m * (1 - Math.abs(sn));
    T.sy = 1 + .025 * m * (1 - 2 * Math.abs(sn)); T.sx = 1 - .015 * m * (1 - 2 * Math.abs(sn));
    T.rot = 4 + 3 * Math.min(1.6, m);
    T.headRot = -2.5 * Math.sin(ph * Math.PI * 4);
    drive = -10 * m + 5 * Math.sin(ph * Math.PI * 4);
  };
  switch (a) {
    case 'walk': case 'crawl': walk(input.phase ?? rig.phase, clamp(input.speed ?? 1, .3, 1.6)); if (a === 'crawl') { T.sy *= .9; T.rot += 10; T.headY = 4; } break;
    case 'climb': {
      const sn = Math.sin((input.phase ?? rig.phase) * Math.PI * 2);
      T.armF = 160 + 20 * sn; T.armB = 160 - 20 * sn; T.armFs = 1.7; T.armBs = 1.7; rig.armBehind = true;
      T.legF = 22 + 22 * sn; T.legB = 22 - 22 * sn; T.legFs = .82; T.legBs = .82;
      T.rootY = -1.2 * Math.abs(sn); T.rot = -3; T.headRot = -9; T.look = .55; T.eyeY = -1.2; drive = -14 + 8 * sn;
      break;
    }
    case 'swing': {
      rig.pin = 'hand';
      const ang = (input.rope || 0) * T.facing, av = (input.ropeVel || 0) * T.facing;
      T.rot = HANG_TILT - ang * ROPE_FOLLOW; T.armF = HANG_ARM; T.armFs = HANG_STRETCH; T.armB = 70 + clamp(-av * .12, -30, 30);
      // Legs and tail trail behind the swing.
      T.legF = clamp(18 - av * .3, -35, 55); T.legB = T.legF - 16; T.legFs = .9; T.legBs = .9;
      T.headRot = clamp(-ang * .3, -14, 14) + 8; T.mouth = .35; T.sy = 1.03; T.sx = .99;
      drive = clamp(av * .35, -40, 40);
      break;
    }
    case 'leap-crouch': // anticipation: down, arms back, lean in
      T.sy = .88; T.sx = 1.07; T.legF = 30; T.legB = 18; T.legFs = .74; T.legBs = .74; T.armF = -38; T.armB = -26;
      T.rot = 9; T.headY = 2.5; T.earF = 10; T.earB = 10; drive = -18; break;
    case 'leap-air': {
      const up = (input.vy ?? 1) > 0;
      if (up) { T.sy = 1.08; T.sx = .96; T.armF = 150; T.armB = 128; T.legF = -16; T.legB = -38; T.legFs = .92; T.rot = 4; drive = -30; }
      else { T.sy = 1.01; T.sx = 1; T.armF = 110; T.armB = 92; T.legF = 30; T.legB = 12; T.legFs = .86; T.legBs = .86; T.rot = -2; drive = 26; T.earF = -14; T.earB = -14; }
      T.mouth = .45; break;
    }
    case 'land':
      T.sy = .87; T.sx = 1.07; T.legF = 24; T.legB = 10; T.legFs = .78; T.legBs = .78; T.armF = 40; T.armB = 30; T.headY = 2; drive = 20; break;
    case 'door': {
      const st = doorStage(input.since ?? 0), knob = input.knob;
      // He stands left of the door; the knob is ahead of him.
      if (knob && (st.name === 'reach' || st.name === 'grip' || st.name === 'push')) {
        const stepIn = st.name === 'push' ? 14 * easeInOut(st.k) : 0;
        T.rootX = stepIn;
        // A high knob: he goes up on his toes for it.
        const far = Math.hypot(knob.x - GEO.shF - stepIn, knob.y - GEO.shoulderY), toes = Math.max(0, far - GEO.armLen * 1.3);
        const lift = Math.min(10, toes) * (st.name === 'reach' ? easeInOut(st.k) : 1);
        T.rootY = -lift; T.legFs = 1 + lift / GEO.legLen; T.legBs = T.legFs;
        const r = reachFor(GEO.shF + stepIn, GEO.shoulderY - lift, knob.x, knob.y);
        const k = st.name === 'reach' ? easeInOut(st.k) : 1;
        T.armF = lerp(REST.armF, r.fwd, k); T.armFs = lerp(1, r.stretch, k);
        if (st.name === 'grip') { T.sy = 1 - .035 * bump(st.k); T.sx = 1 + .02 * bump(st.k); T.headRot = 4 * bump(st.k); }
        if (st.name === 'push') { T.rot = 8 * bump(st.k) + 2; const ph = .5 * easeInOut(st.k); T.legF = 22 * Math.sin(ph * Math.PI * 2); T.legB = -T.legF; T.legFs = Math.max(T.legFs - .2 * bump(st.k), .8); }
        else T.rot = st.name === 'reach' ? 3 * k : 2;
        T.look = 1; T.eyeY = .6;
      } else if (st.name === 'settle') { T.rot = -3 * bump(st.k); T.sy = 1 + .02 * bump(st.k); }
      else { T.rootX = 14; T.look = 1 - easeInOut(st.k); T.armF = 26; T.armB = 28; T.headRot = -3 * bump(st.k); }
      if (st.name === 'done') { T.rootX = 14; T.look = 0; T.armF = 28; T.armB = 30; }
      break;
    }
    case 'front': T.look = 0; T.armF = 28; T.armB = 30; break;
    case 'reach': T.armF = 100; T.armFs = 1.1; T.rot = 3; break;
    case 'sit-hug': T.rootY = 11; T.legF = 84; T.legB = 78; T.legFs = .92; T.legBs = .92; T.armF = 42; T.armB = 36; T.sy = 1 + .015 * breath; T.look = .6; drive = 10; break;
    case 'look-up': T.headRot = -15; T.eyeY = -1.8; T.look = .7; break;
    case 'look-back': T.look = -.6; T.headRot = -5; T.rot = -2; break;
    case 'wave': T.armF = 160 + 16 * Math.sin(t * 13); T.armFs = 1.05; T.look = .3; T.mouth = .3; T.headRot = 4 * Math.sin(t * 6.5); break;
    case 'point': T.armF = 92; T.armFs = 1.15; T.look = .8; break;
    case 'yawn': T.armF = 160; T.armB = 150; T.sy = 1.04; T.mouth = 1; T.headRot = -8; break;
    case 'rub-eye': T.armF = 150; T.armFs = .95; T.look = .5; T.headRot = 6; break;
    case 'rise': T.sy = 1.02; break;
    default: break;
  }
  T.tail0 = clamp(drive, -45, 45);
  return T;
}

const prevOf = (k) => 'tail' + (+k.slice(4) - 1);

/** Advance the rig by dt seconds. Returns the eased pose (plus blink and pin). */
export function stepRig(rig, input = {}, dt = 1 / 60) {
  dt = clamp(dt, 0, .05);
  rig.time += dt;
  const a = input.action || 'stand', still = !!input.still, reduced = !!input.reduced;
  if (input.phase === undefined && (a === 'walk' || a === 'crawl' || a === 'climb')) rig.phase += dt * (a === 'climb' ? 1.4 : 1.7);
  // Events: landing shakes the ears and tail; a fresh crouch tucks them.
  rig.events.length = 0;
  if (a !== rig.lastAction) {
    if (a === 'land') { rig.vel.earF += 500; rig.vel.earB += 420; rig.vel.tail0 += 260; rig.vel.sy -= 1.2; rig.events.push('land'); }
    if (a === 'leap-air' && rig.lastAction === 'leap-crouch') { rig.vel.sy += 1.4; rig.events.push('leap'); }
    rig.lastAction = a;
  }
  const T = targets(rig, input);
  // Ear flick, every few seconds: one ear twitches and wobbles back.
  if (!reduced && !still && rig.time > rig.flickAt) { rig.vel[rig.rand() < .5 ? 'earF' : 'earB'] += 700 + rig.rand() * 500; rig.flickAt = rig.time + 2.8 + rig.rand() * 5; }
  const { cur, vel } = rig;
  if (reduced) { for (const k of CHANNELS) { cur[k] = T[k]; vel[k] = 0; } }
  else {
    const steps = Math.max(1, Math.ceil(dt / (1 / 120))), h = dt / steps;
    for (let i = 0; i < steps; i++) for (const k of CHANNELS) {
      const [kk, z] = SPRING[k];
      // The tail is a chain: each piece chases the one before it.
      const target = k.startsWith('tail') && k !== 'tail0' ? cur[prevOf(k)] * .9 : T[k];
      vel[k] += (kk * (target - cur[k]) - 2 * z * Math.sqrt(kk) * vel[k]) * h;
      cur[k] += vel[k] * h;
    }
  }
  // Restrained squash and stretch: never more than about 13%, volume kept.
  cur.sy = clamp(cur.sy, .86, 1.12); cur.sx = clamp(cur.sx, .93, 1.08);
  // Blink: every few seconds, sometimes twice; not while asleep or held still.
  let eyes = 1;
  if (!reduced && !still) {
    if (rig.time >= rig.blinkAt) { rig.blinkUntil = rig.time + .12; rig.doubleBlink = !rig.doubleBlink && rig.rand() < .25; rig.blinkAt = rig.time + (rig.doubleBlink ? .26 : 2.2 + rig.rand() * 4); }
    if (rig.time < rig.blinkUntil) eyes = .1;
  }
  if (a === 'yawn') eyes = Math.min(eyes, .35);
  if (a === 'rub-eye') eyes = Math.min(eyes, .2);
  return { ...cur, eyes, pin: rig.pin, armBehind: !!rig.armBehind, action: a, events: rig.events };
}

const f = (v) => (Math.round(v * 100) / 100);
/** The tail as a smooth path through its chain of segments. */
export function tailPath(p) {
  let [x, y] = GEO.tailBase, ang = 0;
  const pts = [[x, y]];
  GEO.tailLen.forEach((len, i) => { ang = GEO.tailRest[i] + (p['tail' + i] || 0) * (1 + i * .15); x += Math.cos(ang * RAD) * len; y += Math.sin(ang * RAD) * len; pts.push([x, y]); });
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 1; i < pts.length - 1; i++) { const m = [(pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2]; d += ` Q${f(pts[i][0])} ${f(pts[i][1])} ${f(m[0])} ${f(m[1])}`; }
  const e = pts[pts.length - 1];
  return d + ` L${f(e[0])} ${f(e[1])}`;
}

/** SVG attribute values for every part. */
export function poseAttrs(p) {
  const pinX = p.pin === 'hand' ? HAND.x : 0, pinY = p.pin === 'hand' ? HAND.y : 0;
  const PX = p.pin === 'hand' ? 0 : p.rootX, PY = p.pin === 'hand' ? -100 : p.rootY;
  const face = clamp(p.facing, -1, 1), fs = Math.sign(face || 1) * Math.max(.12, Math.abs(face));
  const limb = (jx, jy, fwd) => `translate(${f(jx)} ${f(jy)}) rotate(${f(-fwd)})`;
  const armB = limbEnd(GEO.shB, GEO.shoulderY, p.armB, GEO.armLen, p.armBs);
  const look = clamp(p.look, -1, 1);
  return {
    mirror: `scale(${f(fs)} 1)`,
    root: `translate(${f(PX)} ${f(PY)}) rotate(${f(p.rot)}) scale(${f(p.sx)} ${f(p.sy)}) translate(${f(-pinX)} ${f(-pinY)})`,
    tail: tailPath(p),
    legF: limb(GEO.hipF, GEO.hipY, p.legF), legFs: `scale(1 ${f(p.legFs)})`,
    legB: limb(GEO.hipB, GEO.hipY, p.legB), legBs: `scale(1 ${f(p.legBs)})`,
    armF: limb(GEO.shF, GEO.shoulderY, p.armF), armFs: `scale(1 ${f(p.armFs)})`, handF: `translate(0 ${f(GEO.armLen * p.armFs)})`,
    armB: limb(GEO.shB, GEO.shoulderY, p.armB), armBs: `scale(1 ${f(p.armBs)})`, handB: `translate(0 ${f(GEO.armLen * p.armBs)})`,
    plush: `translate(${f(armB.x + 9)} ${f(armB.y + 1)}) rotate(${f(-p.armB * .25)})`,
    head: `translate(0 ${f(p.headY)}) rotate(${f(p.headRot)} ${GEO.headX} ${GEO.headY + 20})`,
    face: `translate(${f(look * 9 - 5)} ${f(p.eyeY * .3)})`,
    eyes: `translate(0 ${f(p.eyeY)}) translate(0 -62) scale(1 ${f(p.eyes)}) translate(0 62)`,
    earF: `rotate(${f(p.earF)} 26 -60)`, earB: `rotate(${f(-p.earB)} -22 -60)`,
    earFOpacity: look > .6 ? 0 : 1,
    mouthOpen: f(clamp(p.mouth, 0, 1)),
  };
}
