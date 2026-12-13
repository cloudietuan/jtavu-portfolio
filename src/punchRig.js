// Punch, drawn as a small SVG puppet with named, pivoting parts.
// Original illustration based on photographs by Daiei Onoguchi (Wikimedia Commons,
// CC BY-SA 4.0); this drawing is shared under the same licence. See CREDITS.md.
// Ported from the monkey-tribute project (src/rig.js and src/plush.js). The
// orangutan plush is a generic, original drawing of a rust-orange toy.
//
// Coordinates: the ground is y = 0 and his feet stand on it at x = 0. The view box
// puts that point at the bottom centre of the box, the same foot anchor the
// companion engine has always used (it places the box at x - size/2, y - size).

export const VIEW = Object.freeze({ x: -70, y: -140, w: 140, h: 140 });
export const PARTS = Object.freeze(['tail', 'legBack', 'legFront', 'armBack', 'armFront', 'body', 'head', 'eyes', 'mouth', 'plush']);

// Colours, matched by eye to the reference photos. Every use has a fallback, so the
// drawing works without any stylesheet (the intro frame has its own CSS).
const C = {
  fur: 'var(--fur,#7b6f63)', furShade: 'var(--fur-shade,#685d52)', furLight: 'var(--fur-light,#a59a8d)',
  crown: 'var(--crown,#4b413a)', face: 'var(--face,#ecbcae)', faceRose: 'var(--face-rose,#d99a92)',
  hand: 'var(--hand,#8e766c)', iris: 'var(--iris,#b07a2c)', eye: 'var(--eye,#2a1d15)',
  plush: 'var(--plush,#b5602e)', plushDark: 'var(--plush-dark,#94481f)', plushFace: 'var(--plush-face,#dd9a68)',
};

// The plush, origin at its bottom centre, about 90 units tall.
export function plushShapes(f) {
  return `
    <path d="M-14 -40 C -34 -36 -44 -16 -40 -2" fill="none" stroke="${C.plush}" stroke-width="11" stroke-linecap="round" filter="url(#${f})"/>
    <path d="M14 -40 C 34 -34 44 -14 42 -2" fill="none" stroke="${C.plushDark}" stroke-width="11" stroke-linecap="round" filter="url(#${f})"/>
    <ellipse cx="-40" cy="-1" rx="7" ry="4" fill="${C.plushFace}"/>
    <ellipse cx="42" cy="-1" rx="7" ry="4" fill="${C.plushFace}"/>
    <ellipse cx="0" cy="-24" rx="27" ry="23" fill="${C.plush}" filter="url(#${f})"/>
    <ellipse cx="-12" cy="-3" rx="12" ry="6" fill="${C.plushDark}" filter="url(#${f})"/>
    <ellipse cx="13" cy="-3" rx="12" ry="6" fill="${C.plushDark}" filter="url(#${f})"/>
    <circle cx="0" cy="-60" r="19" fill="${C.plush}" filter="url(#${f})"/>
    <path d="M-11 -64 C -11 -72 -3 -73 0 -68 C 3 -73 11 -72 11 -64 C 12 -55 7 -48 0 -47 C -7 -48 -12 -55 -11 -64 Z" fill="${C.plushFace}"/>
    <circle cx="-5" cy="-63" r="2" fill="#2a1d15"/>
    <circle cx="5" cy="-63" r="2" fill="#2a1d15"/>
    <path d="M-4 -53 Q 0 -50.5 4 -53" fill="none" stroke="#7a3a18" stroke-width="1.3" stroke-linecap="round"/>`;
}

// The wispy fur is an SVG turbulence filter on every limb. It is the costly part of
// drawing him, so slower or data-saving devices (and reduced motion) get plain shapes.
export function shouldUseFluff({ reducedData = false, reducedMotion = false, cores, memory } = {}) {
  if (reducedData || reducedMotion) return false;
  if (Number.isFinite(cores) && cores <= 4) return false;
  if (Number.isFinite(memory) && memory <= 4) return false;
  return true;
}
let fluffDecision;
/** Reads the device once: prefers-reduced-data, prefers-reduced-motion, cores and memory. */
export function detectFluff() {
  if (fluffDecision !== undefined) return fluffDecision;
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const mq = (q) => { try { return !!window.matchMedia?.(q).matches; } catch { return false; } };
  fluffDecision = shouldUseFluff({
    reducedData: mq('(prefers-reduced-data: reduce)'),
    reducedMotion: mq('(prefers-reduced-motion: reduce)'),
    cores: navigator.hardwareConcurrency,
    memory: navigator.deviceMemory,
  });
  return fluffDecision;
}
/** Plain shapes: the same drawing without the fur filter. */
export function stripFluff(markup) {
  return markup.replace(/ filter="url\(#[^)]*\)"/g, '').replace(/<filter [\s\S]*?<\/filter>/g, '');
}

function fluffFilter(id) {
  // Soft, wispy edges for the fur. Small scale keeps it cheap to draw.
  return `<filter id="${id}" x="-20%" y="-20%" width="140%" height="140%">
      <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="4" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="3.2" xChannelSelector="R" yChannelSelector="G"/>
    </filter>`;
}

// ids must be unique per instance: several Punch drawings can share one page.
export function rigMarkup(uid = 'p', { fluff = true } = {}) {
  if (!fluff) return stripFluff(rigMarkup(uid));
  const f = `punch-fluff-${uid}`, coat = `punch-coat-${uid}`, crown = `punch-crown-${uid}`;
  return `<svg class="punch-svg" viewBox="${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}" aria-hidden="true" focusable="false">
  <defs>
    ${fluffFilter(f)}
    <radialGradient id="${coat}" cx="45%" cy="35%" r="70%"><stop offset="0" stop-color="${C.furLight}"/><stop offset="1" stop-color="${C.fur}"/></radialGradient>
    <radialGradient id="${crown}" cx="50%" cy="25%" r="75%"><stop offset="0" stop-color="${C.crown}"/><stop offset="1" stop-color="${C.fur}"/></radialGradient>
  </defs>
  <g class="punch-flip">
    <g class="punch-whole">
      <g data-part="tail" style="transform-origin:-15px -34px">
        <path d="M-15 -34 C -23 -33 -27 -28 -26 -23" fill="none" stroke="${C.fur}" stroke-width="7" stroke-linecap="round" filter="url(#${f})"/>
      </g>
      <g data-part="legBack" style="transform-origin:-6px -28px">
        <rect x="-13" y="-31" width="13" height="30" rx="6.5" fill="${C.furShade}" filter="url(#${f})"/>
        <ellipse cx="-4" cy="-1.5" rx="8" ry="3.8" fill="${C.hand}"/>
      </g>
      <g data-part="armBack" style="transform-origin:6px -58px">
        <rect x="0.5" y="-61" width="10" height="32" rx="5" fill="${C.furShade}" filter="url(#${f})"/>
        <ellipse cx="5.5" cy="-28.5" rx="4.6" ry="5.2" fill="${C.hand}"/>
      </g>
      <g data-part="body">
        <ellipse cx="0" cy="-44" rx="21" ry="24" fill="url(#${coat})" filter="url(#${f})"/>
        <ellipse cx="5" cy="-40" rx="11" ry="15" fill="${C.furLight}" opacity=".55" filter="url(#${f})"/>
      </g>
      <g data-part="plush" style="display:none">
        <g class="punch-plush-inner">${plushShapes(f)}</g>
      </g>
      <g data-part="legFront" style="transform-origin:6px -28px">
        <rect x="-0.5" y="-31" width="13" height="30" rx="6.5" fill="${C.fur}" filter="url(#${f})"/>
        <ellipse cx="8" cy="-1.5" rx="8" ry="3.8" fill="${C.hand}"/>
      </g>
      <g data-part="head" style="transform-origin:4px -66px">
        <ellipse cx="-14" cy="-83" rx="4.2" ry="5.2" fill="${C.faceRose}"/>
        <circle cx="4" cy="-85" r="22.5" fill="url(#${crown})" filter="url(#${f})"/>
        <path d="M-12 -101 Q -6 -112 2 -106 Q 6 -114 12 -106 Q 18 -111 21 -100" fill="${C.crown}" filter="url(#${f})"/>
        <ellipse cx="7" cy="-75" rx="17" ry="11" fill="${C.furLight}" filter="url(#${f})"/>
        <path d="M-5 -93 C -5 -101 3 -102 7 -97 C 11 -102 20 -101 20 -93 C 21 -84 16 -74 8 -72 C 0 -74 -6 -84 -5 -93 Z" fill="${C.face}"/>
        <ellipse cx="8" cy="-77" rx="6.5" ry="4.6" fill="${C.face}"/>
        <g data-part="eyes" style="transform-origin:8px -90px">
          <ellipse cx="2.4" cy="-90" rx="3.6" ry="3.4" fill="${C.faceRose}"/>
          <ellipse cx="13.6" cy="-90" rx="3.6" ry="3.4" fill="${C.faceRose}"/>
          <circle cx="2.4" cy="-90" r="2.7" fill="${C.iris}"/>
          <circle cx="13.6" cy="-90" r="2.7" fill="${C.iris}"/>
          <circle cx="2.6" cy="-90" r="1.25" fill="${C.eye}"/>
          <circle cx="13.8" cy="-90" r="1.25" fill="${C.eye}"/>
          <circle cx="3.3" cy="-91" r=".7" fill="#fff" opacity=".9"/>
          <circle cx="14.5" cy="-91" r=".7" fill="#fff" opacity=".9"/>
        </g>
        <ellipse cx="8" cy="-82.5" rx="2.6" ry="1.6" fill="${C.faceRose}"/>
        <circle cx="7" cy="-82" r=".55" fill="${C.eye}" opacity=".6"/>
        <circle cx="9" cy="-82" r=".55" fill="${C.eye}" opacity=".6"/>
        <path data-part="mouth" d="M4.5 -76.5 Q 8 -74.5 11.5 -76.5" fill="none" stroke="${C.faceRose}" stroke-width="1.3" stroke-linecap="round"/>
      </g>
      <g data-part="armFront" style="transform-origin:10px -58px">
        <rect x="4.5" y="-61" width="10" height="32" rx="5" fill="${C.fur}" filter="url(#${f})"/>
        <ellipse cx="9.5" cy="-28.5" rx="4.6" ry="5.2" fill="${C.hand}"/>
      </g>
    </g>
  </g>
</svg>`;
}

// The plush on its own, for the page. Origin (its feet) is the bottom centre of the box.
export const PLUSH_VIEW = Object.freeze({ x: -50, y: -92, w: 100, h: 100 });
export function plushMarkup(uid = 'q', { fluff = true } = {}) {
  if (!fluff) return stripFluff(plushMarkup(uid));
  const f = `plush-fluff-${uid}`;
  return `<svg class="plush-svg" viewBox="${PLUSH_VIEW.x} ${PLUSH_VIEW.y} ${PLUSH_VIEW.w} ${PLUSH_VIEW.h}" aria-hidden="true" focusable="false">
  <defs>${fluffFilter(f)}</defs>
  <g class="plush-body">${plushShapes(f)}</g>
</svg>`;
}

// Where the plush sits when Punch has it. 'hug': in his lap, held to his chest.
// 'tote': tucked under his arm while he walks. Units are rig units.
export const HELD = Object.freeze({
  hug: { x: 15, y: -24, scale: 0.47, rotate: -4 },
  tote: { x: 9, y: -30, scale: 0.38, rotate: -22 },
});

export const SMILE = 'M4 -77 Q 8 -73 12 -77';
export const MOUTH = 'M4.5 -76.5 Q 8 -74.5 11.5 -76.5';

/** CSS transform strings for a pose. Pure, so it can be tested without a DOM. */
export function poseTransforms(p = {}) {
  const n = (v, d = 2) => (Number.isFinite(v) ? v : 0).toFixed(d);
  const sq = p.squash || 0; // + = squash, - = stretch, volume kept
  const held = p.plush ? HELD[p.plush] : null;
  const squeeze = p.plushSqueeze || 0;
  return {
    flip: `scaleX(${p.facing < 0 ? -1 : 1})`,
    whole: `translate(0px, ${n(p.bob)}px) translate(0px, -48px) rotate(${n(p.lean)}deg) translate(0px, 48px) scale(${n(1 + sq * 0.5, 3)}, ${n(1 - sq, 3)})`,
    tail: `rotate(${n(p.tail)}deg)`,
    legBack: `rotate(${n(p.legBack)}deg)`,
    legFront: `rotate(${n(p.legFront)}deg)`,
    armBack: `rotate(${n(p.armBack)}deg)`,
    armFront: `rotate(${n(p.armFront)}deg)`,
    head: `translate(0px, ${n(p.headDrop)}px) rotate(${n(p.head)}deg)`,
    eyes: `scaleY(${n(Math.max(0.08, Math.min(1, p.eyesOpen ?? 1)))})`,
    mouth: p.smile ? SMILE : MOUTH,
    plush: held ? `translate(${held.x}px, ${held.y}px) rotate(${held.rotate}deg) scale(${n(held.scale * (1 + squeeze * 0.06), 3)}, ${n(held.scale * (1 - squeeze * 0.08), 3)})` : null,
  };
}

export function queryParts(host) {
  const q = (n) => host.querySelector(`[data-part="${n}"]`);
  const parts = { flip: host.querySelector('.punch-flip'), whole: host.querySelector('.punch-whole') };
  for (const name of PARTS) parts[name] = q(name);
  for (const el of host.querySelectorAll('.punch-flip, .punch-whole, [data-part]')) el.style.transformBox = 'view-box';
  parts.whole.style.transformOrigin = '0px 0px';
  parts.flip.style.transformOrigin = '0px 0px';
  if (parts.plush) parts.plush.style.transformOrigin = '0px 0px';
  return parts;
}

export function applyPose(parts, p) {
  const t = poseTransforms(p);
  parts.flip.style.transform = t.flip;
  parts.whole.style.transform = t.whole;
  for (const name of ['tail', 'legBack', 'legFront', 'armBack', 'armFront', 'head', 'eyes']) parts[name].style.transform = t[name];
  if (parts.mouth.getAttribute('d') !== t.mouth) parts.mouth.setAttribute('d', t.mouth);
  if (t.plush) { parts.plush.style.display = ''; parts.plush.style.transform = t.plush; }
  else if (parts.plush.style.display !== 'none') parts.plush.style.display = 'none';
}
