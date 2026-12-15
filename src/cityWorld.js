// Punch's City: the world model. Pure, so it is tested without a browser.
// The city is one long street measured in units (U); 1U is a share of the
// viewport height, so the same world fits a phone and a desktop. Punch moves
// along a path parameter s (U travelled). pathAt(s) says where he is, how high
// (U above the street) and which drawing he is in.

export const BUILDINGS = Object.freeze([
  { id: 'sunset', name: 'Sunset Nails', sign: 'SUNSET', kind: 'salon', w: 32, h: 30, place: 'Mesa, Arizona', when: '2018 to now', title: 'Where it started', body: 'Before anything else there was the front desk of my family’s six-person nail salon. Since 2018 I’ve helped run it and built its brand and online presence: a logo and identity, a services website, and a customer intake experience.', href: '#/a/sunset-nails', link: 'Read the Sunset Nails story', say: 'This is where it started. The front desk, since 2018.' },
  { id: 'summit', name: 'Golden Summit', kind: 'hall', w: 46, h: 40, place: 'Gilbert, Arizona', when: 'Nov 2025', title: 'A room full of possibilities', body: 'My team built Golden Summit Career Day around a question: what would it be like for students to meet people doing the jobs they were curious about? 200+ students came to meet 15+ professionals from places like Honeywell, Vanguard and ASU.', href: '#/a/golden-summit-career-day', link: 'See the event', say: 'I saved you a seat. Look how many people showed up.' },
  { id: 'bayu', name: 'Bayu', kind: 'workshop', w: 36, h: 50, place: 'UC Berkeley', when: 'Since 2026', title: 'Building with other people', body: 'I co-founded Bayu Consulting to help local businesses with marketing and websites. I lead client work and advise high school students as they take on real projects.', href: '#/a/bayu-consulting', link: 'Visit the workshop', say: 'Up the ladder. Bayu builds for local shops.' },
  { id: 'maryvale', name: 'Maryvale', kind: 'clinic', w: 40, h: 36, place: 'Maryvale, Phoenix', when: '2024 to 2025', title: 'Care, closer', body: 'For my AP Research capstone I compared community health programs in Rwanda, Brazil and Ethiopia, then designed a phased health center for Maryvale, Phoenix, with floor plans and a 3D model.', href: 'https://maryvale.lovable.app/', link: 'Open the proposal', say: 'Wheee! A health center, right where people need it.' },
  { id: 'fast', name: 'FAST', kind: 'tower', w: 34, h: 58, place: 'UC Berkeley', when: 'UX@Berkeley', title: 'A runway on the web', body: 'At UX@Berkeley I researched, designed and built a site that gives Fashion and Student Trends a place to show its runways, photography and creative work.', href: 'https://fast-berkeley.vercel.app/', link: 'See the live site', say: 'John made them a runway. I’m practicing my walk.' },
  { id: 'apparel', name: 'JTAVU Apparel', sign: 'APPAREL', kind: 'shop', w: 38, h: 30, place: 'Studio', when: 'Ongoing', title: 'Made to be worn', body: 'An ongoing collection of shirt graphics, class and team identities, and mockups carried through to printed pieces.', href: 'https://jtavu.lovable.app/', link: 'See the apparel', say: 'Graphics you can wear. Team shirts, class shirts, all of it.' },
  { id: 'prints', name: 'Prints', kind: 'lab', w: 34, h: 32, place: 'Selected work', when: 'Drying line', title: 'Prints on the line', body: 'Sunset Nails, Golden Summit, JTAVU Apparel, FAST, the Spartans hoodie and Bayu: brands, sites and graphics, laid out to dry.', href: '#/a/sunset-nails', link: 'Start with Sunset Nails', say: 'Don’t touch, they’re still wet.' },
  { id: 'notes', name: 'Notes', kind: 'kiosk', w: 30, h: 30, place: 'Berkeley', when: 'Field notes', title: 'John’s notes', body: 'Economics and Data Science at UC Berkeley. Started at the front desk of my family’s salon in Mesa; now I build websites and marketing for people with something worth finding.', href: '#/resume', link: 'Read the résumé', say: 'John’s notes. I’m in the picture, look.' },
  { id: 'contact', name: 'Post', kind: 'post', w: 38, h: 38, place: 'An open line', when: 'Say hi', title: 'What are you building?', body: 'Have an idea, a business that should be easier to find, or a project that needs a site? Drop a letter in the box.', href: 'mailto:jtavu3@gmail.com', link: 'Tell me about it', say: 'Have something in mind? John’s listening.' },
]);

export const START = 30, GAP = 16, END = 34;
/** Punch's box size in U, and the distance from his hands to his feet when hanging. */
export const SIZE = 14, PHONE_SIZE = 11;
/** Hands to feet when he hangs from the rope (the rig's hang pose), in U for a given size. */
export const HANG_SHARE = 0.59;
export const REACH = SIZE * HANG_SHARE;
/** Where he stands to open a door: left of it, with the knob just ahead of him (U from the door's middle). */
export const DOOR_STAND = -5.2;
/** The door: width, height, and the knob's distance in from its left edge and height (U). */
export const DOOR = Object.freeze({ w: 9, h: 15.5, knobIn: 1.4, knobY: 5.4 });
/** The street starts with him far enough in that his whole box is on screen. */
export const START_X = 12;

/** Lay the street out: each building gets a left edge x and a door x (U). */
export function layout(buildings = BUILDINGS) {
  let x = START;
  const out = buildings.map((b) => { const o = { ...b, x, door: x + b.w / 2 }; x += b.w + GAP; return o; });
  return { buildings: out, width: x - GAP + END };
}

// The route: segments in path order. Street walking by default, with a
// ladder up Bayu, a rope swing across to Maryvale's roof and a jump down.
export function route(world = layout(), { reach = REACH } = {}) {
  const B = Object.fromEntries(world.buildings.map((b) => [b.id, b]));
  const bayu = B.bayu, mary = B.maryvale;
  const ladderX = bayu.x + 3;
  const segs = [];
  let s = 0;
  const add = (seg) => { segs.push({ ...seg, s0: s, s1: s + seg.len }); s += seg.len; };
  add({ type: 'walk', x0: START_X, x1: ladderX, y: 0, len: ladderX - START_X });
  add({ type: 'climb', x: ladderX, y0: 0, y1: bayu.h, len: bayu.h * 0.6 });
  add({ type: 'walk', x0: ladderX, x1: bayu.x + bayu.w - 1, y: bayu.h, len: bayu.w - 4 });
  const sx0 = bayu.x + bayu.w - 1, sx1 = mary.x + 2;
  add({ type: 'swing', x0: sx0, x1: sx1, y0: bayu.h, reach, pivot: { x: (sx0 + sx1) / 2, y: bayu.h + reach + 16 }, len: (sx1 - sx0) * 1.3 });
  // He lets go at the top of the arc and drops onto Maryvale's roof.
  add({ type: 'jump', x0: sx1, x1: mary.x + 7, y0: bayu.h, y1: mary.h, peak: 3, len: 8, nocrouch: true });
  add({ type: 'walk', x0: mary.x + 7, x1: mary.x + mary.w - 2, y: mary.h, len: mary.w - 9 });
  const jx0 = mary.x + mary.w - 2, jx1 = jx0 + 10;
  add({ type: 'jump', x0: jx0, x1: jx1, y0: mary.h, y1: 0, peak: 8, len: 14 });
  add({ type: 'walk', x0: jx1, x1: world.width - 12, y: 0, len: world.width - 12 - jx1 });
  return { segs, length: s, world };
}

const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/**
 * Where Punch is at path parameter s.
 * returns {x, y, mode, art?, t, tilt, hands?}
 *   hands: true when the drawing is pinned by its hands (y is then the hand point)
 */
export function pathAt(r, s) {
  s = clamp(s, 0, r.length);
  const seg = r.segs.find((q) => s <= q.s1) || r.segs[r.segs.length - 1];
  const t = seg.len ? clamp((s - seg.s0) / seg.len, 0, 1) : 1;
  switch (seg.type) {
    case 'climb': return { x: seg.x, y: lerp(seg.y0, seg.y1, t), mode: 'climb', art: Math.floor(t * seg.len / 2.2) % 2 ? 'climb-2' : 'climb-1', t, tilt: 0 };
    case 'swing': {
      // The rope swings him on an arc under the pivot: slow at the ends, fastest at the bottom.
      const e = (1 - Math.cos(Math.PI * t)) / 2;
      const x = lerp(seg.x0, seg.x1, e);
      const rope = Math.hypot(seg.x0 - seg.pivot.x, seg.y0 + seg.reach - seg.pivot.y);
      const dx = x - seg.pivot.x;
      const handY = seg.pivot.y - Math.sqrt(Math.max(0, rope * rope - dx * dx));
      const ang = Math.atan2(dx, seg.pivot.y - handY) * 180 / Math.PI;
      return { x, y: handY, mode: 'swing', art: t < 0.5 ? 'swing-fwd' : 'swing-back', t, tilt: -ang * 0.6, hands: true, pivot: seg.pivot, ang };
    }
    case 'jump': {
      // Anticipation crouch, an arc through the air, a landing squash.
      const a = seg.nocrouch ? 0 : 0.12;
      if (t < a) return { x: seg.x0, y: seg.y0, mode: 'jump', art: 'leap-crouch', t, tilt: 0 };
      if (t > 0.9) return { x: seg.x1, y: seg.y1, mode: 'jump', art: 'land', t, tilt: 0 };
      const k = (t - a) / (0.9 - a);
      const y = lerp(seg.y0, seg.y1, k) + seg.peak * 4 * k * (1 - k);
      return { x: lerp(seg.x0, seg.x1, k), y: Math.max(seg.y1, y), mode: 'jump', art: 'leap-air', t, tilt: (k - 0.5) * 16 };
    }
    default: return { x: lerp(seg.x0, seg.x1, t), y: seg.y, mode: 'walk', t, tilt: 0 };
  }
}

/** The path parameter where Punch stands in front of (or on top of) each building. */
export function stops(r) {
  const out = [];
  for (const b of r.world.buildings) {
    // Find the first s whose x is the building's middle.
    let best = 0, bd = Infinity;
    // On the street he stops left of the door, ready to open it; on a roof, in the middle.
    const want = (p) => (p.y > 0 ? b.door : b.door + DOOR_STAND);
    for (let s = 0; s <= r.length; s += 0.25) { const p = pathAt(r, s); const d = Math.abs(p.x - want(p)) + (p.mode === 'walk' ? 0 : 50); if (d < bd) { bd = d; best = s; } }
    out.push({ id: b.id, s: best });
  }
  return out;
}

/** The door's knob for a door that is `open` (0..1) open: the door is hinged on its right, so the knob travels right. */
export function knobAt(b, open = 0) {
  const left = b.door - DOOR.w / 2, scale = 1 - 0.82 * open;
  return { x: left + DOOR.w * (1 - scale) + DOOR.knobIn * scale, y: DOOR.knobY };
}

/** Which building Punch is at (within its walls), or null. */
export function buildingAt(world, x) {
  return world.buildings.find((b) => x >= b.x - 2 && x <= b.x + b.w + 2) || null;
}

/** Ease the shown position toward the scroll target with a speed cap (U/s), frame-rate independent. */
export function follow(cur, target, dt, maxSpeed = 70) {
  const d = target - cur;
  const want = d * (1 - Math.exp(-dt * 7));
  const cap = maxSpeed * dt;
  return Math.abs(d) < 0.01 ? target : cur + clamp(want, -cap, cap);
}
