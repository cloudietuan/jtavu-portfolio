import { useEffect, useRef } from 'react';
import './punchSprite.css';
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
    let lastFacing = 0, lastTilt = NaN, lastPin = '';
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
        if (now >= blinkAt) { blinkUntil = now + 130; blinkAt = now + 2400 + Math.random() * 3800; }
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
      if (tilt !== lastTilt) { lastTilt = tilt; rig.style.transform = tilt ? `rotate(${tilt}deg)` : ''; }
      id = requestAnimationFrame(draw);
    };
    const onReady = (name) => { if (name === pending) pending = ''; };
    listeners.add(onReady);
    id = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(id); listeners.delete(onReady); };
  }, []);
  return <span ref={host} className={`punch-sprite${props.className ? ` ${props.className}` : ''}`} aria-hidden="true">
    <span className="punch-mirror"><span className="punch-rig">
      <img alt="" draggable="false" decoding="async" style={{ opacity: 0 }} />
      <img alt="" draggable="false" decoding="async" style={{ opacity: 0 }} />
    </span></span>
  </span>;
}
