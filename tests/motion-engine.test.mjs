import test from 'node:test';
import assert from 'node:assert/strict';
import { createMotionAnalyzer } from '../src/motion/engine.mjs';

function pose(kneeAngle = 180, options = {}) {
  const p = Array(33).fill(null);
  const visibility = options.visibility ?? 1;
  const set = (i, x, y) => { p[i] = { x, y, visibility }; };
  set(11, .44, .18); set(12, .56, .18);
  set(23, .44, .35); set(24, .56, .35);
  set(25, .44, .58); set(26, .56, .58);
  const rad = (180 - kneeAngle) * Math.PI / 180;
  set(27, .44 + Math.sin(rad) * .23, .58 + Math.cos(rad) * .23);
  set(28, .56 + Math.sin(rad) * .23, .58 + Math.cos(rad) * .23);
  set(13, .4, .3); set(14, .6, .3); set(15, .4, .42); set(16, .6, .42);
  return p;
}
function run(analyzer, angle, count, clock) {
  const out = [];
  for (let i = 0; i < count; i++) out.push(analyzer.push(pose(angle), clock.value += 75));
  return out;
}
function calibrated(exercise = 'squat') {
  const a = createMotionAnalyzer(exercise);
  const clock = { value: 0 };
  run(a, 180, 30, clock);
  return { a, clock };
}

test('squat counts only a full controlled descent and return', () => {
  const { a, clock } = calibrated();
  run(a, 130, 12, clock);
  const returned = run(a, 180, 12, clock);
  assert.equal(returned.filter(x => x.event?.type === 'rep').length, 1);
  assert.equal(a.getProgress().reps, 1);
});

test('partial squat, standing still and random small movement do not count', () => {
  const { a, clock } = calibrated();
  run(a, 165, 10, clock);
  run(a, 180, 10, clock);
  for (const angle of [177, 183, 174, 186, 179, 181, 180, 175, 184, 180]) {
    a.push(pose(angle), clock.value += 75);
  }
  assert.equal(a.getProgress().reps, 0);
});

test('poor confidence and occluded joints pause counting', () => {
  const { a, clock } = calibrated();
  const poor = pose(130, { visibility: .2 });
  for (let i = 0; i < 5; i++) assert.equal(a.push(poor, clock.value += 75).status, 'lost');
  assert.equal(a.getProgress().reps, 0);
});

test('tracking loss requires stable recovery and recalibration before counting', () => {
  const { a, clock } = calibrated();
  const occluded = pose(130);
  occluded[26] = { x: .56, y: .58, visibility: .1 };
  a.push(occluded, clock.value += 75);
  for (let i = 0; i < 10; i++) a.push(pose(180), clock.value += 75);
  assert.equal(a.getProgress().reps, 0);
  assert.equal(a.getProgress().calibrated, false);
  run(a, 180, 30, clock);
  run(a, 130, 12, clock);
  const done = run(a, 180, 12, clock);
  assert.equal(done.filter(x => x.event?.type === 'rep').length, 1);
});

test('exercise-specific analyzer rejects unsupported movement identifiers', () => {
  assert.throws(() => createMotionAnalyzer('generic_bounce'), /Unsupported exercise/);
});

test('joint-angle utility rejects degenerate points and computes a straight joint', async () => {
  const { jointAngle } = await import('../src/motion/engine.mjs');
  assert.equal(jointAngle({x:0,y:0},{x:1,y:0},{x:2,y:0}), 180);
  assert.equal(jointAngle({x:0,y:0},{x:0,y:0},{x:1,y:1}), null);
});
