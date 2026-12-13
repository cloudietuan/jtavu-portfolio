import { useEffect, useId, useMemo, useRef } from 'react';
import { rigMarkup, queryParts, applyPose, detectFluff } from './punchRig.js';
import { spritePose, smoothPose, SMOOTHED } from './punchPoses.js';

// Punch as a jointed SVG puppet. Takes the same props the engine always passed to
// the sprite (frame, walking, standing, action, head, tail, facing...) plus his own:
//   move / moveProgress  one of Punch's moves (hug, glance, flip, groom, wave...)
//   dragging / swing     held up by the visitor: he dangles and sways
//   sleeping             asleep, curled up
//   calm                 still and hugging his plush (pause, reduced motion)
//   withPlush, carrying  he has his plush with him (hugged when resting, else tucked under an arm)
// The pose is recomputed every animation frame from the latest props, eased so
// changes never snap, with a blink every few seconds.
export function PunchSprite(props) {
  const host = useRef(null);
  const latest = useRef(props);
  latest.current = props;
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const markup = useMemo(() => ({ __html: rigMarkup(uid, { fluff: detectFluff() }) }), [uid]);
  useEffect(() => {
    const el = host.current;
    if (!el) return undefined;
    const parts = queryParts(el);
    let id = 0, last = performance.now(), prev = null, lastKey = '';
    let blinkIn = 1.5 + Math.random() * 3, blink = 0;
    const draw = (now) => {
      const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
      last = now;
      const p = latest.current;
      let pose = spritePose(p, now / 1000);
      blinkIn -= dt;
      if (blinkIn <= 0) { blink = 0.14; blinkIn = 2 + Math.random() * 4; }
      if (blink > 0) { blink -= dt; pose.eyesOpen = Math.min(pose.eyesOpen ?? 1, 0.1); }
      pose = smoothPose(prev, pose, dt);
      pose.facing = p.facing < 0 ? -1 : 1;
      prev = pose;
      // Skip the style writes when nothing visible changed (a still, calm Punch costs almost nothing).
      const key = SMOOTHED.map((k) => (pose[k] ?? 0).toFixed(2)).join() + pose.facing + (pose.plush || '') + (pose.smile ? 1 : 0);
      if (key !== lastKey) { lastKey = key; applyPose(parts, pose); }
      id = requestAnimationFrame(draw);
    };
    draw(performance.now());
    return () => cancelAnimationFrame(id);
  }, []);
  return <span ref={host} className={`punch-sprite${props.className ? ` ${props.className}` : ''}`} aria-hidden="true" dangerouslySetInnerHTML={markup} />;
}
