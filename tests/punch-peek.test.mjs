import test from 'node:test';
import assert from 'node:assert/strict';
import {PEEK_DURATION,peekPoses,peekFrameAt,WAKE_SKIP,peekDirection} from '../homepage-src/src/punchPeek.js';
import {wakePoses,wakeFrameAt,wakeDuration} from '../homepage-src/src/punchWake.js';

test('peek reacts within the first beat and only uses existing wake-sheet frames', () => {
  assert.equal(peekPoses.reduce((t,[,d])=>t+d,0), PEEK_DURATION);
  assert.ok(PEEK_DURATION <= 1200);
  assert.equal(peekFrameAt(0), 1);
  assert.equal(peekFrameAt(200), 2);
  assert.equal(peekFrameAt(1199), 5);
  const known=new Set(wakePoses.map(([f])=>f));
  for (const [f] of peekPoses) assert.ok(known.has(f), `frame ${f} is an existing pose`);
});
test('after the peek the wake resumes at the stretch, so the whole intro gets shorter', () => {
  assert.equal(wakeFrameAt(WAKE_SKIP), 6);
  assert.ok(PEEK_DURATION + wakeDuration - WAKE_SKIP < wakeDuration);
});
test('Punch leans toward the tap, and to the right for keyboard', () => {
  assert.equal(peekDirection(100, 300), -1);
  assert.equal(peekDirection(500, 300), 1);
  assert.equal(peekDirection(0, 300), 1);
  assert.equal(peekDirection(undefined, 300), 1);
});
