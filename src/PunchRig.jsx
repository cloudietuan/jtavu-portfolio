import { Component, useEffect, useId, useRef, useState } from 'react';
import { PunchSprite } from './PunchSprite.jsx';
import { GEO, PALETTE as C, actionFromArt, createRig, poseAttrs, stepRig } from './punchCityRig.js';
import './punchRig.css';

// Punch drawn as a layered SVG rig (punchCityRig.js does the motion). One rAF
// loop reads the latest input (props or a `live` ref the city writes every
// frame) and writes transforms straight to the parts; React renders once.
// The loop stops in hidden tabs and holds a still pose under reduced motion.
// If anything here throws, PunchFigure swaps in the old hand-drawn sprite.

const L = { stroke: C.line, strokeWidth: 2.2, strokeLinejoin: 'round', strokeLinecap: 'round' };

function Leg({ partRef, scaleRef }) {
  return <g ref={partRef}><g ref={scaleRef}>
    <rect x="-4.2" y="-2" width="8.4" height={GEO.legLen + 2} rx="4" fill={C.fur} {...L} />
  </g><ellipse cx="2" cy={GEO.legLen - 1} rx="6.4" ry="3.8" fill={C.paw} {...L} /></g>;
}
function Arm({ partRef, scaleRef, handRef }) {
  return <g ref={partRef}>
    <g ref={scaleRef}><rect x="-3.4" y="-2" width="6.8" height={GEO.armLen + 1} rx="3.4" fill={C.fur} {...L} /></g>
    <g ref={handRef}><circle cx="0" cy="0" r="4.1" fill={C.paw} {...L} /></g>
  </g>;
}

function RigSvg({ r }) {
  const clip = `punch-head-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  return <svg className="punch-rig-svg" viewBox="-50 -100 100 100" overflow="visible" aria-hidden="true" focusable="false">
    <defs><clipPath id={clip}><ellipse cx={GEO.headX} cy={GEO.headY} rx={GEO.headRx - 1} ry={GEO.headRy - 1} /></clipPath></defs>
    <g ref={r('mirror')}><g ref={r('root')}>
      <path ref={r('tail')} d="" fill="none" stroke={C.line} strokeWidth="7.6" strokeLinecap="round" strokeLinejoin="round" />
      <path ref={r('tailFur')} d="" fill="none" stroke={C.fur} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <g className="pr-back"><Leg partRef={r('legB')} scaleRef={r('legBs')} /></g>
      <g className="pr-back"><Arm partRef={r('armB')} scaleRef={r('armBs')} handRef={r('handB')} /></g>
      <ellipse cx="0" cy="-25" rx="14.5" ry="15.5" fill={C.fur} {...L} />
      <ellipse cx="3.5" cy="-22" rx="8" ry="8.5" fill={C.furShade} opacity=".35" />
      <g ref={r('plush')}>
        <ellipse cx="0" cy="5" rx="6.2" ry="7" fill={C.plush} {...L} strokeWidth="1.8" />
        <circle cx="-5.8" cy="-4" r="2.6" fill={C.plushShade} {...L} strokeWidth="1.6" />
        <circle cx="5.8" cy="-4" r="2.6" fill={C.plushShade} {...L} strokeWidth="1.6" />
        <circle cx="0" cy="-4" r="6.4" fill={C.plush} {...L} strokeWidth="1.8" />
        <ellipse cx="0" cy="-3" rx="4.2" ry="3.4" fill={C.plushFace} />
        <circle cx="-1.6" cy="-4" r=".8" fill={C.eye} /><circle cx="1.6" cy="-4" r=".8" fill={C.eye} />
      </g>
      <Leg partRef={r('legF')} scaleRef={r('legFs')} />
      <g ref={r('head')}>
        <g ref={r('earB')}><circle cx="-23" cy="-61" r="9.5" fill={C.fur} {...L} /><circle cx="-23.5" cy="-61" r="5.6" fill={C.earIn} /></g>
        <g ref={r('earF')}><circle cx="29" cy="-61" r="8.6" fill={C.fur} {...L} /><circle cx="29.5" cy="-61" r="5" fill={C.earIn} /></g>
        <ellipse cx={GEO.headX} cy={GEO.headY} rx={GEO.headRx} ry={GEO.headRy} fill={C.fur} {...L} />
        <path d="M2 -88 C -2 -96 6 -100 10 -95" fill="none" stroke={C.line} strokeWidth="6" strokeLinecap="round" />
        <path d="M2 -88 C -2 -96 6 -100 10 -95" fill="none" stroke={C.fur} strokeWidth="3" strokeLinecap="round" />
        <g clipPath={`url(#${clip})`}><g ref={r('face')}>
          <path d="M-12 -66 C -12 -78 4 -80 8 -71 C 12 -80 28 -78 28 -66 C 30 -52 20 -43 8 -43 C -4 -43 -14 -52 -12 -66 Z" fill={C.face} />
          <ellipse cx="-6" cy="-53" rx="4.4" ry="2.8" fill={C.cheek} opacity=".75" />
          <ellipse cx="22" cy="-53" rx="4.4" ry="2.8" fill={C.cheek} opacity=".75" />
          <g ref={r('eyes')}>
            <ellipse cx="0" cy="-62" rx="4.1" ry="5.3" fill={C.eye} /><circle cx="1.3" cy="-64" r="1.5" fill={C.shine} />
            <ellipse cx="16" cy="-62" rx="4.1" ry="5.3" fill={C.eye} /><circle cx="17.3" cy="-64" r="1.5" fill={C.shine} />
          </g>
          <ellipse cx="8" cy="-56" rx="1.3" ry=".9" fill={C.cheek} />
          <path ref={r('smile')} d="M3.5 -51.5 Q 8 -47.5 12.5 -51.5" fill="none" stroke={C.line} strokeWidth="1.5" strokeLinecap="round" />
          <ellipse ref={r('mouth')} cx="8" cy="-50" rx="2.6" ry="3" fill="#7a2a1c" opacity="0" />
        </g></g>
      </g>
      <Arm partRef={r('armF')} scaleRef={r('armFs')} handRef={r('handF')} />
    </g></g>
  </svg>;
}

const ATTR_PARTS = ['mirror', 'root', 'legF', 'legFs', 'legB', 'legBs', 'armF', 'armFs', 'handF', 'armB', 'armBs', 'handB', 'plush', 'head', 'face', 'eyes', 'earF', 'earB'];

/** The rig on its own. Props: art (old frame name) or live ref {action|art, facing, phase, speed, vy, rope, ropeVel, since, knob}; still. */
export function PunchRig(props) {
  const parts = useRef({});
  const latest = useRef(props); latest.current = props;
  const ref = (name) => (el) => { parts.current[name] = el; };
  useEffect(() => {
    const rig = createRig(Math.floor(Math.random() * 1e9));
    const reduce = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
    const last = {};
    let id = 0, prevT = 0;
    const set = (name, attr, value) => { const k = name + attr; if (last[k] === value) return; last[k] = value; parts.current[name]?.setAttribute(attr, value); };
    const draw = (now) => {
      try {
        const p = latest.current, lv = p.live?.current;
        const src = lv || p;
        const input = { ...src, action: src.action || actionFromArt(src.art || p.art), facing: src.facing ?? p.facing ?? 1, still: !!(p.still || src.still), reduced: !!reduce?.matches };
        const dt = prevT ? (now - prevT) / 1000 : 1 / 60; prevT = now;
        const pose = stepRig(rig, input, dt);
        if (p.onEvent && pose.events.length) pose.events.forEach(p.onEvent);
        // Climbing, the front arm reaches up behind his head.
        if (pose.armBehind !== last.armBehind) {
          last.armBehind = pose.armBehind;
          const arm = parts.current.armF, head = parts.current.head;
          if (arm && head && head.parentNode) head.parentNode.insertBefore(arm, pose.armBehind ? head : head.nextSibling);
        }
        const a = poseAttrs(pose);
        for (const n of ATTR_PARTS) set(n, 'transform', a[n]);
        set('tail', 'd', a.tail); set('tailFur', 'd', a.tail);
        set('mouth', 'opacity', String(a.mouthOpen)); set('smile', 'opacity', String(1 - a.mouthOpen));
      } catch (err) { p0fail(err); return; }
      id = requestAnimationFrame(draw);
    };
    const p0fail = (err) => { cancelAnimationFrame(id); id = 0; latest.current.onFail?.(err); };
    const vis = () => { cancelAnimationFrame(id); id = 0; if (!document.hidden) { prevT = 0; id = requestAnimationFrame(draw); } };
    document.addEventListener('visibilitychange', vis);
    if (!document.hidden) id = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(id); document.removeEventListener('visibilitychange', vis); };
  }, []);
  return <span className={`punch-rig-host${props.className ? ` ${props.className}` : ''}`} data-punch-rig aria-hidden="true"><RigSvg r={ref} /></span>;
}

class Guard extends Component {
  constructor(p) { super(p); this.state = { failed: false }; }
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(err) { this.props.onFail?.(err); }
  render() { return this.state.failed ? null : this.props.children; }
}

/** Forced sprite: ?punch=sprite, or a browser without SVG transforms. */
export function rigSupported() {
  if (typeof window === 'undefined') return false;
  try { if (new URLSearchParams(location.search).get('punch') === 'sprite') return false; } catch {}
  return typeof SVGGraphicsElement !== 'undefined' && 'transform' in SVGGraphicsElement.prototype;
}

/** Punch: the rig, or the old sprite if the rig cannot run. Same props as PunchSprite. */
export function PunchFigure(props) {
  const [failed, setFailed] = useState(() => !rigSupported());
  // Kept for diagnosis (no console noise): window.__punchRigError.
  const fail = (err) => { try { window.__punchRigError = String(err?.stack || err || 'rig failed'); } catch {} setFailed(true); };
  if (failed) {
    const { live, ...rest } = props;
    // The sprite understands art names; translate a live rig action back for it.
    const spriteLive = live ? { get current() { const c = live.current || {}; return { ...c, art: c.art || c.fallbackArt || 'stand' }; } } : undefined;
    return <PunchSprite {...rest} live={spriteLive} />;
  }
  return <Guard onFail={fail}><PunchRig {...props} onFail={fail} /></Guard>;
}
