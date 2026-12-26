/**
 * RepRealm motion engine V5.
 * Deterministic, exercise-specific analysis over MediaPipe Pose Landmarker points.
 * All coordinates are normalized image coordinates; joint angles are computed
 * from landmarks, never from a single landmark's absolute position.
 */
export const MOTION_CONFIG = Object.freeze({
  minVisibility: 0.68,
  minVisibleRatio: 0.95,
  calibrationFrames: 24,
  smoothingAlpha: 0.38,
  inferenceIntervalMs: 75,
  minCycleMs: 550,
  maxCycleMs: 6500,
  repCooldownMs: 800,
  minAngleExcursion: 18,
  minNormalizedExcursion: 0.16,
  maxFrameAngleDelta: 24,
  maxFrameNormalizedDelta: 0.14,
  maxTorsoDeviation: 25,
});

const LANDMARKS = {
  squat: [[24, 26, 28], [23, 25, 27], [12, 24], [11, 23]],
  sit_to_stand: [[24, 26, 28], [23, 25, 27], [12, 24], [11, 23]],
  marching: [[23, 25, 27], [24, 26, 28], [11, 23], [12, 24]],
  shoulder_mobility: [[11, 13, 15], [12, 14, 16], [11, 12]],
  wall_press: [[11, 13, 15], [12, 14, 16], [11, 23], [12, 24]],
  seated_knee_extension: [[24, 26, 28], [23, 25, 27], [11, 23], [12, 24]],
  seated_marching: [[23, 25, 27], [24, 26, 28], [11, 23], [12, 24]],
  seated_arm_raise: [[11, 13, 15], [12, 14, 16], [11, 12]],
};

export function jointAngle(a, b, c) {
  if (![a, b, c].every((p) => p && Number.isFinite(p.x) && Number.isFinite(p.y))) return null;
  const ax = a.x - b.x, ay = a.y - b.y;
  const cx = c.x - b.x, cy = c.y - b.y;
  const lengths = Math.hypot(ax, ay) * Math.hypot(cx, cy);
  if (lengths < 1e-6) return null;
  const cosine = Math.max(-1, Math.min(1, (ax * cx + ay * cy) / lengths));
  return Math.acos(cosine) * 180 / Math.PI;
}

function pointOk(p, minVisibility) {
  return !!p && Number.isFinite(p.x) && Number.isFinite(p.y) &&
    (p.visibility ?? p.presence ?? 0) >= minVisibility;
}

function featureFor(exercise, p, kneeSide) {
  if (exercise === 'seated_knee_extension') {
    const [hip, knee, ankle] = kneeSide;
    return { primary: jointAngle(p[hip], p[knee], p[ankle]) };
  }
  const rightKnee = jointAngle(p[24], p[26], p[28]);
  const leftKnee = jointAngle(p[23], p[25], p[27]);
  const rightElbow = jointAngle(p[12], p[14], p[16]);
  const leftElbow = jointAngle(p[11], p[13], p[15]);
  const shoulderSpan = Math.max(0.08, Math.hypot(p[11].x - p[12].x, p[11].y - p[12].y));
  const hasHips = !!p[23] && !!p[24] && Number.isFinite(p[23].x) && Number.isFinite(p[24].x);
  const torso = hasHips ? Math.max(0.08, (Math.hypot(p[11].x - p[23].x, p[11].y - p[23].y) +
    Math.hypot(p[12].x - p[24].x, p[12].y - p[24].y)) / 2) : shoulderSpan;
  const shoulderX = (p[11].x + p[12].x) / 2, shoulderY = (p[11].y + p[12].y) / 2;
  const hipX = hasHips ? (p[23].x + p[24].x) / 2 : null;
  const hipY = hasHips ? (p[23].y + p[24].y) / 2 : null;
  const torsoTilt = hasHips ? Math.atan2(shoulderX - hipX, hipY - shoulderY) * 180 / Math.PI : null;
  switch (exercise) {
    // ACT-009: hip-midpoint drop normalized by torso length is the primary
    // front/oblique-view signal; knee angle is retained as an observable metric.
    case 'squat': return { primary: hipY, hipMidY: hipY, kneeAngle: rightKnee ?? leftKnee, torso, torsoTilt, shoulderSpan };
    case 'sit_to_stand': return { primary: rightKnee ?? leftKnee, secondary: leftKnee, torso, torsoTilt, shoulderSpan };
    case 'wall_press': return { primary: rightElbow ?? leftElbow, secondary: leftElbow, torso, torsoTilt, shoulderSpan };
    case 'marching':
    case 'seated_marching': {
      const rightLift = (p[24].y - p[26].y) / torso;
      const leftLift = (p[23].y - p[25].y) / torso;
      return { rightLift, leftLift, primary: Math.max(rightLift, leftLift), torso, shoulderSpan };
    }
    case 'shoulder_mobility':
    case 'seated_arm_raise': {
      const rightLift = (p[11].y - p[15].y) / shoulderSpan;
      const leftLift = (p[12].y - p[16].y) / shoulderSpan;
      return { rightLift, leftLift, primary: Math.max(rightLift, leftLift), torso, shoulderSpan };
    }
    default: return { primary: null, torso, shoulderSpan };
  }
}

function requiredFor(exercise) {
  return LANDMARKS[exercise] || [];
}

export function createMotionAnalyzer(exercise, options = {}) {
  if (!LANDMARKS[exercise]) throw new Error(`Unsupported exercise: ${exercise}`);
  const config = { ...MOTION_CONFIG, ...options };
  let smoothed = null;
  let kneeSide = null;
  let neutral = null;
  let samples = 0;
  let phase = 'calibrating';
  let phaseAt = 0;
  let lastRepAt = -Infinity;
  let reps = 0;
  let lastSide = '';
  let liftState = { right: 'down', left: 'down' };
  let bilateralState = 'down';
  let lostAt = null;
  let lastTimestamp = -Infinity;
  let stableFrames = 0;
  let previousPrimary = null;
  let cycleStable = true;

  const resetCycle = () => { phase = 'ready'; phaseAt = 0; };
  const lost = (timestamp, reason) => {
    if (lostAt === null) lostAt = timestamp;
    phase = 'tracking-lost';
    stableFrames = 0;
    return { status: 'lost', phase, reps, quality: 'poor', feedback: reason, event: null, metrics: {} };
  };

  return {
    exercise,
    reset() {
      kneeSide = null;
      smoothed = null; neutral = null; samples = 0; phase = 'calibrating';
      phaseAt = 0; lastRepAt = -Infinity; reps = 0; lastSide = '';
      liftState = { right: 'down', left: 'down' }; bilateralState = 'down'; lostAt = null;
      lastTimestamp = -Infinity; stableFrames = 0; previousPrimary = null; cycleStable = true;
    },
    push(landmarks, timestamp = performance.now()) {
      if (!Number.isFinite(timestamp) || timestamp <= lastTimestamp) {
        return lost(Number.isFinite(timestamp) ? timestamp : 0, 'Waiting for a fresh camera frame.');
      }
      const dt = timestamp - lastTimestamp;
      lastTimestamp = timestamp;
      if (dt > 1200 && samples >= config.calibrationFrames) {
        lostAt = timestamp;
        phase = 'tracking-lost';
      }
      let needed = [...new Set(requiredFor(exercise).flat())];
      if (exercise === 'seated_knee_extension') {
        if (lostAt !== null) kneeSide = null;
        kneeSide ??= LANDMARKS.seated_knee_extension.slice(0, 2)
          .find(side => side.every(i => pointOk(landmarks?.[i], config.minVisibility)));
        if (!kneeSide) return lost(timestamp, 'Show your hip, knee and ankle on the same side.');
        needed = kneeSide;
      }
      const visible = needed.filter((i) => pointOk(landmarks?.[i], config.minVisibility));
      const ratio = visible.length / needed.length;
      if (ratio < config.minVisibleRatio) return lost(timestamp, 'I cannot see the joints needed for this movement. Reposition the camera.');
      if (lostAt !== null) {
        stableFrames += 1;
        if (stableFrames < 8) return { status: 'recovering', phase: 'tracking-lost', reps, quality: 'fair', feedback: 'Hold still briefly while tracking recovers.', event: null, metrics: {} };
        lostAt = null;
        smoothed = null;
        neutral = null;
        samples = 0;
        phase = 'calibrating';
        stableFrames = 0;
      }
      const next = landmarks.map((point, i) => {
        if (!pointOk(point, config.minVisibility)) return point;
        const previous = smoothed?.[i];
        if (!previous || !pointOk(previous, config.minVisibility)) return { ...point };
        return {
          ...point,
          x: previous.x + config.smoothingAlpha * (point.x - previous.x),
          y: previous.y + config.smoothingAlpha * (point.y - previous.y),
        };
      });
      smoothed = next;
      const f = featureFor(exercise, smoothed, kneeSide);
      if (!Number.isFinite(f.primary)) return lost(timestamp, 'The camera angle does not show the required joints clearly.');
      const quality = ratio >= 0.95 ? 'good' : 'fair';
      if (samples < config.calibrationFrames) {
        const candidate = f.primary;
        if (neutral && Math.abs(candidate - neutral.primary) > (exercise.includes('march') || exercise.includes('raise') || exercise === 'shoulder_mobility' ? 0.09 : 9)) {
          neutral = null; samples = 0;
          return { status: 'calibrating', phase, reps, quality, feedback: 'Hold a comfortable starting position to calibrate.', event: null, metrics: {} };
        }
        if (!neutral) neutral = { primary: candidate, hipMidY: f.hipMidY, rightLift: f.rightLift, leftLift: f.leftLift, torsoTilt: f.torsoTilt };
        else {
          neutral.primary += (candidate - neutral.primary) / (samples + 1);
          if (Number.isFinite(f.rightLift)) neutral.rightLift += (f.rightLift - neutral.rightLift) / (samples + 1);
          if (Number.isFinite(f.leftLift)) neutral.leftLift += (f.leftLift - neutral.leftLift) / (samples + 1);
          if (Number.isFinite(f.torsoTilt)) neutral.torsoTilt += (f.torsoTilt - neutral.torsoTilt) / (samples + 1);
        }
        samples += 1;
        phase = samples >= config.calibrationFrames ? 'ready' : 'calibrating';
        return { status: 'calibrating', phase, reps, quality, feedback: `Calibrating · ${samples}/${config.calibrationFrames}`, event: null, metrics: {} };
      }

      const delta = exercise === 'squat' ? (f.hipMidY - neutral.hipMidY) / f.torso : f.primary - neutral.primary;
      let event = null, feedback = '';
      const angleExercise = ['sit_to_stand', 'seated_knee_extension', 'wall_press'].includes(exercise);
      const threshold = exercise === 'squat'
        ? (options.minNormalizedExcursion ?? 0.25)
        : angleExercise
          ? (options.minAngleExcursion ?? config.minAngleExcursion)
          : (options.minNormalizedExcursion ?? config.minNormalizedExcursion);
      const direction = exercise === 'squat' || exercise === 'sit_to_stand' ||
        exercise === 'seated_knee_extension' || exercise === 'wall_press' ? 1 : -1;
      const excursion = delta * direction;
      const now = timestamp;
      const frameDelta = previousPrimary === null ? 0 : Math.abs(f.primary - previousPrimary) / (exercise === 'squat' ? f.torso : 1);
      previousPrimary = f.primary;
      const unstableFrame = exercise === 'squat' ? frameDelta > config.maxFrameNormalizedDelta : angleExercise && frameDelta > config.maxFrameAngleDelta;
      if (unstableFrame) feedback = 'Try moving a little more slowly.';
      const torsoDeviation = Number.isFinite(f.torsoTilt) && Number.isFinite(neutral.torsoTilt)
        ? Math.abs(f.torsoTilt - neutral.torsoTilt) : null;
      const torsoIssue = (exercise === 'squat' || exercise === 'sit_to_stand') &&
        torsoDeviation !== null && torsoDeviation > config.maxTorsoDeviation;

      if (exercise === 'marching' || exercise === 'seated_marching') {
        const sides = [
          { name: 'right', value: f.rightLift - neutral.rightLift },
          { name: 'left', value: f.leftLift - neutral.leftLift },
        ];
        for (const side of sides) {
          const raised = side.value >= threshold;
          if (liftState[side.name] === 'down' && raised) {
            liftState[side.name] = 'up'; phaseAt = now;
          } else if (liftState[side.name] === 'up' && !raised && now - phaseAt >= config.minCycleMs / 2) {
            liftState[side.name] = 'down';
            if (now - lastRepAt >= config.repCooldownMs && (!lastSide || lastSide !== side.name)) {
              reps += 1; lastRepAt = now; lastSide = side.name;
              event = { type: 'rep', exercise, reps, side: side.name };
              feedback = 'That movement was completed. Well done.';
            }
          }
        }
        phase = liftState.right === 'up' || liftState.left === 'up' ? 'moving' : 'ready';
      } else if (exercise === 'shoulder_mobility' || exercise === 'seated_arm_raise') {
        const right = f.rightLift - neutral.rightLift;
        const left = f.leftLift - neutral.leftLift;
        const bothRaised = right >= threshold && left >= threshold;
        if (bilateralState === 'down' && bothRaised) {
          bilateralState = 'up'; phaseAt = now;
        } else if (bilateralState === 'up' && !bothRaised && now - phaseAt >= config.minCycleMs / 2) {
          bilateralState = 'down';
          if (now - lastRepAt >= config.repCooldownMs) {
            reps += 1; lastRepAt = now;
            event = { type: 'rep', exercise, reps, side: 'bilateral' };
            feedback = 'That movement was completed. Well done.';
          }
        }
        phase = bilateralState === 'up' ? 'moving' : 'ready';
      } else {
        if (phase === 'ready' && excursion >= threshold * 0.62) {
          phase = 'active'; phaseAt = now; cycleStable = !unstableFrame;
        } else if (phase === 'active' && excursion >= threshold) {
          phase = 'peak';
          if (unstableFrame) cycleStable = false;
        } else if (phase === 'peak' && excursion <= (exercise === 'squat' ? 0.08 : threshold * 0.28)) {
          const duration = now - phaseAt;
          if (cycleStable && !torsoIssue && duration >= config.minCycleMs && duration <= config.maxCycleMs && now - lastRepAt >= config.repCooldownMs) {
            reps += 1; lastRepAt = now;
            event = { type: 'rep', exercise, reps };
            feedback = 'That repetition was completed. Well done.';
          }
          phase = 'ready';
          phaseAt = 0;
          cycleStable = true;
        } else if (phase === 'active' && excursion <= (exercise === 'squat' ? 0.08 : threshold * 0.28)) {
          // A partial movement returned before reaching the calibrated range.
          // Disarm it without counting so the next full cycle can start cleanly.
          phase = 'ready';
          phaseAt = 0;
          feedback = 'Move through a comfortable, complete range before returning to start.';
          cycleStable = true;
        } else if (phase !== 'ready' && now - phaseAt > config.maxCycleMs) {
          phase = 'ready'; phaseAt = 0; cycleStable = true;
          feedback = 'Return to your comfortable starting position and try a controlled movement.';
        }
      }
      if (torsoIssue && !feedback) feedback = 'Keep your torso steady and stay within a comfortable range.';
      return {
        status: 'tracking', phase, reps, quality, feedback, event,
        form: {
          torsoDeviationDegrees: torsoDeviation === null ? null : Math.round(torsoDeviation),
          torsoObservable: torsoDeviation !== null,
          kneeAlignment: exercise === 'squat' ? 'not_assessed_single_camera' : 'not_applicable',
          movementStable: !unstableFrame && cycleStable,
        },
        metrics: {
          jointAngle: angleExercise ? Math.round(f.primary) : exercise === 'squat' ? Math.round(f.kneeAngle) : undefined,
          normalizedExcursion: Number.isFinite(excursion) ? Number(excursion.toFixed(3)) : undefined,
          visibleLandmarks: visible.length,
          requiredLandmarks: needed.length,
        },
      };
    },
    getProgress() { return { reps, phase, calibrated: samples >= config.calibrationFrames }; },
  };
}
