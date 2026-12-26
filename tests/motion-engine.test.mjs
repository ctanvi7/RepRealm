import test from 'node:test';
import assert from 'node:assert/strict';
import { createMotionAnalyzer, MOTION_CONFIG } from '../src/motion/engine.mjs';
import { tracker as legacyPointerTracker } from '../src/motion.mjs';

function pose(kneeAngle = 180, options = {}) {
  const p = Array(33).fill(null);
  const visibility = options.visibility ?? 1;
  const set = (i, x, y) => { p[i] = { x, y, visibility }; };
  set(11, .44, .18); set(12, .56, .18);
  const hipDrop = Math.max(0, (180 - kneeAngle) / 50 * .06);
  set(23, .44, .35 + hipDrop); set(24, .56, .35 + hipDrop);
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

function poseFor(exercise, value, visibility = 1) {
  const p = pose(180, { visibility });
  const set = (i, x, y) => { p[i] = { x, y, visibility }; };
  if (exercise === 'sit_to_stand' || exercise === 'seated_knee_extension') {
    const angle = value;
    const rad = (180 - angle) * Math.PI / 180;
    set(27, .44 + Math.sin(rad) * .23, .58 + Math.cos(rad) * .23);
    set(28, .56 + Math.sin(rad) * .23, .58 + Math.cos(rad) * .23);
  } else if (exercise === 'wall_press') {
    const rad = (180 - value) * Math.PI / 180;
    set(15, .4 + Math.sin(rad) * .15, .4 + Math.cos(rad) * .15);
    set(16, .6 + Math.sin(rad) * .15, .4 + Math.cos(rad) * .15);
  } else if (exercise === 'marching' || exercise === 'seated_marching') {
    const kneeY = value === 'up' ? .4 : .58;
    set(26, .56, kneeY); set(28, .56, kneeY + .23);
    set(25, .44, .58); set(27, .44, .81);
  } else if (exercise === 'shoulder_mobility' || exercise === 'seated_arm_raise') {
    const wristY = value === 'up' ? .02 : .42;
    set(15, .4, wristY); set(16, .6, wristY);
  }
  return p;
}
function exerciseRun(analyzer, exercise, value, count, clock) {
  const out = [];
  for (let i = 0; i < count; i++) out.push(analyzer.push(poseFor(exercise, value), clock.value += 75));
  return out;
}

test('sit-to-stand and seated knee extension use extension-return cycles', () => {
  for (const exercise of ['sit_to_stand', 'seated_knee_extension']) {
    const a = createMotionAnalyzer(exercise);
    const clock = { value: 0 };
    exerciseRun(a, exercise, 105, 30, clock);
    exerciseRun(a, exercise, 165, 12, clock);
    const result = exerciseRun(a, exercise, 105, 12, clock);
    assert.equal(result.filter(x => x.event?.type === 'rep').length, 1, exercise);
  }
});

test('wall press requires an elbow extension and controlled return', () => {
  const a = createMotionAnalyzer('wall_press');
  const clock = { value: 0 };
  exerciseRun(a, 'wall_press', 95, 30, clock);
  exerciseRun(a, 'wall_press', 145, 12, clock);
  const result = exerciseRun(a, 'wall_press', 95, 12, clock);
  assert.equal(result.filter(x => x.event?.type === 'rep').length, 1);
});

test('marching and shoulder mobility count alternating completed movement cycles', () => {
  for (const [exercise, up, down] of [
    ['marching', 'up', 'down'],
    ['seated_marching', 'up', 'down'],
    ['shoulder_mobility', 'up', 'down'],
    ['seated_arm_raise', 'up', 'down'],
  ]) {
    const a = createMotionAnalyzer(exercise);
    const clock = { value: 0 };
    exerciseRun(a, exercise, down, 30, clock);
    exerciseRun(a, exercise, up, 8, clock);
    const result = exerciseRun(a, exercise, down, 8, clock);
    assert.ok(result.some(x => x.event?.type === 'rep'), exercise);
  }
});

test('synthetic benchmark: legacy wrist-pointer misses a squat while pose analyzer detects its full cycle', () => {
  const legacy = legacyPointerTracker();
  const modern = createMotionAnalyzer('squat');
  const clock = { value: 0 };
  let legacyActivations = 0;
  for (let i = 0; i < 30; i++) {
    const points = pose(180);
    if (legacy(points, clock.value += 75) === 'activate') legacyActivations += 1;
    modern.push(points, clock.value);
  }
  for (let i = 0; i < 12; i++) {
    const points = pose(130);
    if (legacy(points, clock.value += 75) === 'activate') legacyActivations += 1;
    modern.push(points, clock.value);
  }
  for (let i = 0; i < 12; i++) {
    const points = pose(180);
    if (legacy(points, clock.value += 75) === 'activate') legacyActivations += 1;
    modern.push(points, clock.value);
  }
  assert.equal(legacyActivations, 0, 'the old pointer watches a static wrist, not the squat cycle');
  assert.equal(modern.getProgress().reps, 1);
});

test('confidence gate is conservative and does not infer form from occluded landmarks', () => {
  assert.equal(MOTION_CONFIG.minVisibility, 0.68);
  assert.equal(MOTION_CONFIG.minVisibleRatio, 0.95);
  const a = createMotionAnalyzer('squat');
  const clock = { value: 0 };
  run(a, 180, 30, clock);
  const frame = pose(180);
  frame[26].visibility = 0.1;
  assert.equal(a.push(frame, clock.value += 75).status, 'lost');
  assert.equal(a.getProgress().reps, 0);
});

test('seated knee extension counts with only the camera-facing leg visible', () => {
  const analyzer = createMotionAnalyzer('seated_knee_extension');
  let time = 0;
  const sample = (angle, frames) => Array.from({ length: frames }, () => {
    const pose = poseFor('seated_knee_extension', angle);
    return analyzer.push(pose.map((point, index) => [23, 25, 27].includes(index) ? point : null), time += 75);
  });
  sample(105, 30);
  assert.equal(analyzer.getProgress().calibrated, true);
  assert.equal(sample(165, 12).filter(result => result.event).length, 0);
  assert.equal(sample(105, 12).filter(result => result.event?.type === 'rep').length, 1);
});
