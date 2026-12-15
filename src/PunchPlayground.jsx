import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { placeFixtures, resolveAnchor, fixtureSize } from './punchPlayground.js';
import './punchPlayground.css';

// Punch's playground: thin ink-line ropes, shelves and a tyre swing in the
// page margins, plus whatever he has built (signs, shelves, notes, a lookout).
// Everything sits in page coordinates in a layer under him and scrolls with
// the page. Fixtures are placed only where they touch no text, image or
// control; on phones (no margins) there are none.
const RANGES = '#work,.featured-stories,.project-index,#offer,#experience,#about';
const BLOCKERS = 'h1,h2,h3,h4,h5,p,a,button,li,img,video,input,select,textarea,label,figure,blockquote,summary,dialog,[role=button],.hall-frame,.offer-card,.highlight-card,.exp-door';

function pageRect(el) { const b = el.getBoundingClientRect(); return { left: b.left, right: b.right, top: b.top + scrollY, bottom: b.bottom + scrollY }; }

export function PunchPlayground({ size, active, builds = [], building = null, registry, onRemove, hidden = false }) {
  const [fixtures, setFixtures] = useState([]);
  const [placed, setPlaced] = useState([]);
  const layer = useRef(null);
  // Fixtures: measured after layout, and again when the page height or width changes.
  useEffect(() => {
    if (!active) return undefined;
    let last = '', timer = 0;
    const measure = () => {
      const key = `${innerWidth}|${document.documentElement.scrollHeight}|${size}`;
      if (key === last) return;
      last = key;
      const ranges = [...document.querySelectorAll(RANGES)].map(pageRect).filter((r) => r.bottom - r.top > 200);
      const obstacles = [...document.querySelectorAll(BLOCKERS)].filter((e) => !e.closest('.punch-playground,.punch-companion,.punch-control-panel')).map(pageRect).filter((r) => r.right - r.left > 0 && r.bottom - r.top > 0);
      setFixtures(placeFixtures({ width: document.documentElement.clientWidth, ranges, obstacles, size }));
    };
    const soon = () => { clearTimeout(timer); timer = setTimeout(measure, 400); };
    timer = setTimeout(measure, 900);
    const poll = setInterval(measure, 4000);
    window.addEventListener('resize', soon);
    return () => { clearTimeout(timer); clearInterval(poll); window.removeEventListener('resize', soon); };
  }, [active, size]);
  // Builds are pinned to page sections; resolve where they are now.
  useEffect(() => {
    if (!active) return undefined;
    const resolve = () => {
      const w = document.documentElement.clientWidth;
      setPlaced(builds.map((b) => {
        const el = document.getElementById(b.anchor);
        const box = el && resolveAnchor(b, pageRect(el), w);
        return box ? { ...b, ...box } : null;
      }).filter(Boolean));
    };
    resolve();
    const poll = setInterval(resolve, 3000);
    window.addEventListener('resize', resolve);
    return () => { clearInterval(poll); window.removeEventListener('resize', resolve); };
  }, [active, builds]);
  useLayoutEffect(() => {
    if (!registry) return;
    registry.current = { layer: layer.current, fixtures, builds: placed };
  }, [fixtures, placed, registry]);
  if (!active) return null;
  const all = [...fixtures.map((f) => ({ ...f, fixture: true })), ...placed, ...(building && !placed.some((b) => b.id === building.id) ? [{ ...building, ghost: true }] : [])];
  return createPortal(<div ref={layer} className={`punch-playground${hidden ? ' is-hidden' : ''}`} aria-hidden={false}>
    {all.map((f) => {
      const progress = building && building.id === f.id ? building.progress : 1;
      const style = { left: f.left, top: f.top, width: f.w, height: f.h, '--build': progress };
      const kind = f.kind;
      const cls = `punch-fixture punch-fixture-${kind}${f.fixture ? '' : ' punch-build'}${progress < 1 ? ' is-building' : ''}`;
      const remove = !f.fixture && !f.ghost && progress >= 1 && <button type="button" className="punch-build-remove" aria-label={`Remove Punch’s ${kind}`} onClick={() => onRemove?.(f.id)}>×</button>;
      if (kind === 'rope') return <div key={f.id} className={cls} data-fixture={f.id} style={style} aria-hidden="true"><i className="punch-hook" /><i className="punch-rope-line" /><i className="punch-rope-knot" /></div>;
      if (kind === 'tyre') return <div key={f.id} className={cls} data-fixture={f.id} style={style} aria-hidden="true"><i className="punch-hook" /><span className="punch-swing-arm"><i className="punch-rope-line" /><i className="punch-tyre" /></span></div>;
      if (kind === 'shelf') return <div key={f.id} className={cls} data-fixture={f.id} style={style}><i className="punch-shelf-plank" /><i className="punch-shelf-bracket" /><i className="punch-shelf-bracket" />{remove}</div>;
      if (kind === 'lookout') return <div key={f.id} className={cls} data-fixture={f.id} style={style}><i className="punch-crate" /><i className="punch-crate" />{remove}</div>;
      if (kind === 'sign') return <div key={f.id} className={cls} data-fixture={f.id} style={style}><a className="punch-sign-board" href={`#${f.target}`} data-side={f.side}>{f.label || 'Look!'}<span aria-hidden="true">{f.side > 0 ? ' ←' : ' →'}</span></a><i className="punch-sign-post" />{remove}</div>;
      if (kind === 'note') return <div key={f.id} className={cls} data-fixture={f.id} style={style}><p className="punch-note-text">{f.text}<small>— Punch</small></p>{remove}</div>;
      return null;
    })}
  </div>, document.body);
}
export { fixtureSize };
