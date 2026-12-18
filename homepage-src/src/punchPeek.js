import { wakePoses } from './punchWake.js';

// Tapping the doghouse: Punch reacts at once instead of waking slowly.
// Anticipation (a sleepy blink while the house flinches), he pops his head up,
// leans toward the tap, then follows through into the stretch and stand.
// Frames are the existing wake-sheet poses, so he looks exactly the same.
export const PEEK_DURATION = 1200;
export const peekPoses = [
  [1, 120],  // anticipation: eyes flicker, house squashes
  [2, 330],  // head pops up out of the curl
  [5, 750],  // alert, looking out toward the tap, then settle
];

export function peekFrameAt(elapsed) {
  let end = 0;
  for (const [frame, duration] of peekPoses) {
    end += duration;
    if (elapsed < end) return frame;
  }
  return peekPoses[peekPoses.length - 1][0];
}

// After the peek the wake picks up at the play-bow stretch, skipping the
// sleepy blinks the peek already covered.
export const WAKE_SKIP = wakePoses.slice(0, wakePoses.findIndex(([frame]) => frame === 6))
  .reduce((total, [, duration]) => total + duration, 0);

// Which way Punch leans: toward the tap, or right for keyboard activation.
export function peekDirection(tapX, punchCenterX) {
  if (!Number.isFinite(tapX) || !Number.isFinite(punchCenterX) || tapX === 0) return 1;
  return tapX < punchCenterX ? -1 : 1;
}
