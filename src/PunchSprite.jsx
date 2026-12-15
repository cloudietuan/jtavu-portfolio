import { useEffect, useRef } from 'react';
import './punchSprite.css';
import { createLife, stepLife } from './punchLife.js';
import { FRAMES, frameUrl, frameLayout, frameForPose, resolveFrame, blendMs } from './punchFrames.js';

// Punch drawn from his hand-drawn frames, one drawing at a time like a 2D
// cartoon. Two stacked images take turns: the next drawing is put on the
// hidden one and only shown once it has loaded, so there is never a blank
// frame. Quiet pose changes dissolve for ~90ms; action drawings cut.
//
// Props: the engine's pose vocabulary (frame, walking, standing, action,
// actionProgress, move, moveProgress, dragging, swing, sleeping, calm, facing),
// plus `art` (a drawing by name), `tilt` (degrees about his pin point: feet,
// hands or the wall) and `still` (no blinking, for paused/reduced motion).

const ready = new Set();
const loading = new Map();
const listeners = new Set();
function load(name) {
  if (ready.has(name) || loading.has(name) || typeof Image === 'undefined') return;
  const img = new Image();
  img.decoding = 'async';
  const done = () => { loading.delete(name); ready.add(name); listeners.forEach((f) => f(name)); };
  loading.set(name, img);
  img.onload = () => { (img.decode ? img.decode().catch(() => {}) : Promise.resolve()).then(done); };
  img.onerror = () => loading.delete(name);
  img.src = frameUrl(name);
}
// Start with what he needs first, then everything else while the browser is idle.
const FIRST = ['stand', 'stand-blink', 'walk-1', 'walk-2', 'walk-3', 'walk-4', 'leap-crouch', 'leap-air', 'land', 'sit-hug'];
let preloaded = false;
export function preloadPunchFrames() {
  if (preloaded || typeof window === 'undefined') return;
  preloaded = true;
  FIRST.forEach(load);
  const rest = () => FRAMES.forEach(load);
  if (window.requestIdleCallback) requestIdleCallback(rest, { timeout: 1500 }); else setTimeout(rest, 400);
}
const has = (n) => ready.has(n);

export function PunchSprite(props) {
  const host = useRef(null);
  const latest = useRef(props);
  latest.current = props;
  useEffect(() => {
    preloadPunchFrames();
    const el = host.current;
    if (!el) return undefined;
    const mirror = el.firstChild, rig = mirror.firstChild;
    const imgs = [...rig.querySelectorAll('img')];
    let front = 0, shown = '', want = '', pending = '', id = 0;
    let blinkAt = performance.now() + 1800 + Math.random() * 3000, blinkUntil = 0, heldSince = 0;
    let lastFacing = 0, lastPin = '', lastRig = '', lastT = 0, blinks = 0;
    // Secondary action (breathing, squash and stretch, lean) on top of the drawings.
    const life = createLife();
    const reduce = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
    const cursor = { x: 0, y: 0, at: -1e9 };
    const onMove = (e) => { if (e.pointerType === 'mouse' || e.pointerType === 'pen') { cursor.x = e.clientX; cursor.y = e.clientY; cursor.at = performance.now(); } };
    window.addEventListener('pointermove', onMove, { passive: true });
    let feet = null, feetAt = -1e9, sy0 = typeof scrollY === 'number' ? scrollY : 0, scrollV = 0;
    const place = (img, name) => {
      const l = frameLayout(name);
      if (!l) return;
      img.style.width = `${l.width}%`; img.style.left = `${l.left}%`; img.style.top = `${l.top}%`;
      img.dataset.frame = name;
      return l;
    };
    let swapping = '';
    const show = (name, now) => {
      const back = imgs[1 - front];
      if (back.dataset.frame !== name || !back.complete) {
        place(back, name);
        const url = frameUrl(name);
        if (!back.src.endsWith(url)) back.src = url;
        if (!back.complete) {
          // Not painted yet: keep the current drawing until it is.
          if (swapping !== name) { swapping = name; back.onload = () => { swapping = ''; if (want === name) swap(name, performance.now()); }; }
          return;
        }
      }
      swap(name, now);
    };
    const swap = (name, now) => {
      const l = frameLayout(name);
      const back = imgs[1 - front], cur = imgs[front];
      const fade = blendMs(shown, name);
      back.style.transition = fade ? `opacity ${fade}ms linear` : 'none';
      cur.style.transition = fade ? `opacity ${fade}ms linear` : 'none';
      back.style.opacity = '1'; back.style.zIndex = '2'; cur.style.zIndex = '1';
      // A dissolve fades the old drawing out underneath the new one, so the
      // two never both look half there.
      cur.style.transition = fade ? `opacity ${fade}ms linear` : 'none';
      back.style.transition = 'none';
      cur.style.opacity = '0';
      front = 1 - front; shown = name; heldSince = now;
      if (l && l.pin !== lastPin) { lastPin = l.pin; rig.style.transformOrigin = `${l.originX}% ${l.originY}%`; el.dataset.pin = l.pin; }
      el.dataset.frame = name;
    };
    const draw = (now) => {
      const props0 = latest.current, lv = props0.live?.current;
      // A live override (monkey moves write it every frame without re-rendering React).
      const p = lv ? { ...props0, art: lv.art, facing: lv.facing ?? props0.facing, tilt: lv.tilt } : props0;
      let name = resolveFrame(frameForPose(p), has);
      // Secondary action: he blinks every few seconds when standing still.
      if (name === 'stand' && !p.still) {
        // Sometimes a double blink, so the rhythm never reads as a metronome.
        if (now >= blinkAt) { blinkUntil = now + 120; blinks = blinks ? 0 : (Math.random() < 0.25 ? 1 : 0); blinkAt = blinks ? now + 260 : now + 2200 + Math.random() * 4200; }
        if (now < blinkUntil && has('stand-blink')) name = 'stand-blink';
      }
      if (name !== want) { want = name; }
      // A drawing holds for at least 1/16 s, so quick pose flips never flicker.
      if (want !== shown && now - heldSince > 60) {
        if (has(want)) show(want, now);
        else { load(want); pending = want; if (!shown && has('stand')) show('stand', now); }
      }
      const facing = p.facing < 0 ? -1 : 1;
      if (facing !== lastFacing) { lastFacing = facing; mirror.style.transform = facing < 0 ? 'scaleX(-1)' : ''; }
      const tilt = Number.isFinite(p.tilt) ? Math.round(p.tilt * 10) / 10 : 0;
      const dt = lastT ? (now - lastT) / 1000 : 0; lastT = now;
      // Scroll speed, smoothed, for the overlapping lean.
      const y = window.scrollY; if (dt > 0) scrollV += ((y - sy0) / dt - scrollV) * Math.min(1, dt * 10); sy0 = y;
      if (now - feetAt > 120) { feetAt = now; const b = el.getBoundingClientRect(); feet = { x: b.left + b.width / 2, y: b.bottom, w: b.width }; }
      const still = !!p.still || !!reduce?.matches || !!p.dragging;
      const near = now - cursor.at < 4000 && feet && feet.w > 0 ? { dx: cursor.x - feet.x, dy: cursor.y - feet.y } : null;
      const l = stepLife(life, { frame: shown || name, dt, still, cursor: near, scrollV: -scrollV });
      const rot = Math.round((tilt + l.rot * facing) * 100) / 100;
      const scale = l.sx !== 1 || l.sy !== 1 ? ` scale(${l.sx},${l.sy})` : '';
      const t = `${rot ? `rotate(${rot}deg)` : ''}${scale}`;
      if (t !== lastRig) { lastRig = t; rig.style.transform = t; }
      id = requestAnimationFrame(draw);
    };
    const onReady = (name) => { if (name === pending) pending = ''; };
    listeners.add(onReady);
    // Nothing runs while the tab is hidden; on return he resumes without a catch-up jump.
    const vis = () => { cancelAnimationFrame(id); id = 0; if (!document.hidden) { lastT = 0; id = requestAnimationFrame(draw); } };
    document.addEventListener('visibilitychange', vis);
    if (!document.hidden) id = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(id); listeners.delete(onReady); document.removeEventListener('visibilitychange', vis); window.removeEventListener('pointermove', onMove); };
  }, []);
  return <span ref={host} className={`punch-sprite${props.className ? ` ${props.className}` : ''}`} aria-hidden="true">
    <span className="punch-mirror"><span className="punch-rig">
      <img alt="" draggable="false" decoding="async" style={{ opacity: 0 }} />
      <img alt="" draggable="false" decoding="async" style={{ opacity: 0 }} />
    </span></span>
  </span>;
}
