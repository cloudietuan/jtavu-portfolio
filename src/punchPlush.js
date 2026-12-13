// Punch's orangutan plush and his habits with it. Pure: no DOM, no timers.
// Habits come from the Ichikawa City Zoo notes about Punch (Feb 27 and Mar 10, 2026):
// he hugs the plush for comfort, carries it around, and sits by it, glancing back.
//
// Where the plush can be:
//   'with'     Punch has it (hugged when he rests, tucked under an arm otherwise)
//   'rest'     sitting on a page surface (it scrolls with the page)
//   'held'     the visitor is dragging it
//   'falling'  dropped by the visitor, on its way down to a surface

const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

/** Box size of the plush on the page, from Punch's own box size. */
export const plushSize = (size) => Math.round(size * 0.5);

/**
 * Where Punch stands to be beside the plush: on the side he is already on,
 * unless that side runs off the surface. span: {minX, maxX} he can stand in.
 */
export function besidePlush(plushX, punchX, span, size) {
  const gap = size * 0.42;
  const side = punchX <= plushX ? -1 : 1;
  let x = plushX + side * gap;
  if (x < span.minX || x > span.maxX) x = plushX - side * gap;
  return clamp(x, span.minX, span.maxX);
}

/** Where he sets the plush down: just in front of him, kept on the surface. */
export function setDownX(punchX, facing, span, size) {
  return clamp(punchX + (facing < 0 ? -1 : 1) * size * 0.4, span.minX, span.maxX);
}

/**
 * Which plush habit to start when he is free to choose something to do.
 * ctx: {mode, sameSurface, visible, otherSurface, calm}
 * Returns 'hug' | 'tote' | 'glance' | 'visit' | 'putDown' | null (do something else).
 */
export function pickPlushHabit(ctx, random = Math.random) {
  const { mode, sameSurface = false, visible = false, otherSurface = false, calm = false } = ctx;
  const roll = random();
  if (mode === 'with') {
    // Carrying it: now and then he settles it down beside him and sits by it.
    if (roll < 0.35) return 'putDown';
    if (roll < 0.6) return 'hug';
    return null;
  }
  if (mode !== 'rest' || !visible) return null;
  if (sameSurface) {
    if (roll < 0.22) return 'hug';
    if (roll < 0.34) return 'glance';
    if (roll < (calm ? 0.38 : 0.44)) return 'tote';
    return null;
  }
  // It is somewhere else on the screen: sometimes he goes over to it.
  if (otherSurface && roll < (calm ? 0.12 : 0.2)) return 'visit';
  return null;
}

/**
 * Where a dropped plush comes to rest. platforms: [{id, left, right, y}] in viewport
 * pixels; (x, y) is the drop point. It falls straight down onto the first surface
 * below; with nothing directly below it rolls onto the nearest surface below the
 * drop point; with nothing below at all, the nearest surface anywhere. null if none.
 */
export function plushLanding(platforms, x, y, margin = 10) {
  const list = (platforms || []).filter((p) => p.right - p.left > margin * 2);
  if (!list.length) return null;
  const inside = (p) => clamp(x, p.left + margin, p.right - margin);
  const below = list.filter((p) => p.y >= y - 4);
  const under = below.filter((p) => x >= p.left && x <= p.right).sort((a, b) => a.y - b.y)[0];
  if (under) return { platform: under, x: inside(under) };
  const pool = below.length ? below : list;
  const dist = (p) => Math.abs(inside(p) - x) + Math.abs(p.y - y) * 0.5;
  const best = [...pool].sort((a, b) => dist(a) - dist(b))[0];
  return { platform: best, x: inside(best) };
}

/** Every third tap on Punch is a backflip, when he is free to do one. */
export function isBackflipTap(count, { canPerform = true } = {}) {
  return canPerform && count > 0 && count % 3 === 0;
}

/** A plush left out of sight for a long while: he goes and gets it. */
export const PLUSH_FORGOTTEN_MS = 30000;
export function shouldRetrieve({ mode, visible, unseenMs, idle }) {
  return mode === 'rest' && !visible && idle && unseenMs >= PLUSH_FORGOTTEN_MS;
}

/**
 * What a tap on Punch does. Every third tap is a backflip: right away when he is
 * standing on a surface, queued for his landing when he is mid-hop, otherwise
 * (docked, paused, reduced motion) the tap opens his menu as usual.
 */
export function tapAction(count, { living = false, perched = false, airborne = false } = {}) {
  if (!isBackflipTap(count, { canPerform: living })) return 'menu';
  if (perched) return 'flip';
  if (airborne) return 'queue';
  return 'menu';
}
/** A queued backflip waits for him to land, but not forever. */
export const FLIP_QUEUE_MS = 5000;
export function queuedFlip(queuedAt, now) {
  if (!queuedAt) return 'none';
  return now - queuedAt <= FLIP_QUEUE_MS ? 'run' : 'expired';
}

/**
 * Going to get a plush that is out of sight. He walks to the end of his surface on
 * the plush's side, then hops off the screen edge toward it (up if it is above the
 * view, down if below). plushY is the plush's viewport y (negative when above).
 */
export function retrievePlan({ plushX, plushY, punchX, span, viewW, viewH, size }) {
  const dir = plushY < viewH / 2 ? 'up' : 'down';
  const side = plushX < punchX ? -1 : 1;
  const edgeX = side < 0 ? span.minX : span.maxX;
  const exit = {
    x: clamp(edgeX + side * size * 0.8, size / 2, viewW - size / 2),
    y: dir === 'up' ? -size * 1.6 : viewH + size * 1.6,
  };
  return { dir, side, edgeX, exit };
}
/** Timing of the trip: the hop off screen, then a moment away before he hops back with it. */
export const RETRIEVE_TIMING = Object.freeze({ leave: 650, away: 900 });
