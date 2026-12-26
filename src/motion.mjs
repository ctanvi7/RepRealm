export function tracker() {
  let count=0, origin=0, filtered=0, armed=false, last=-Infinity;
  function reset(){count=0;origin=0;filtered=0;armed=false;}
  return (landmarks,time)=>{
    const a=landmarks?.[12], b=landmarks?.[16], c=landmarks?.[11];
    if(![a,b,c].every(p=>p && p.visibility>=.75 && Number.isFinite(p.x)&&Number.isFinite(p.y))){reset();return 'unreliable';}
    const span=Math.hypot(a.x-c.x,a.y-c.y);
    if(span<.08){reset();return 'unreliable';}
    const x=(b.x-a.x)/span;
    if(count<24){if(count && Math.abs(x-origin/count)>.18)reset();origin+=x;count++;return 'calibrating';}
    filtered=.7*filtered+.3*(x-origin/count);
    if(Math.abs(filtered)<.15)armed=true;
    if(armed && Math.abs(filtered)>.45 && time-last>900){armed=false;last=time;return 'activate';}
    return 'tracking';
  };
}

/**
 * Rich exercise analyzer for on-screen coaching feedback.
 *
 * Returns an object (never mutates game state). Measurements are derived from
 * MediaPipe pose landmarks and are intentionally coarse: they support camera
 * positioning and general coaching, NOT clinical joint alignment or injury
 * assessment.
 *
 * Fields:
 *  event        - 'unreliable' | 'calibrating' | 'tracking' | 'too_close' | 'too_far' | 'out_of_frame'
 *  confidence   - 0..1 average landmark visibility
 *  repCount     - completed repetitions (cooldown-gated)
 *  message      - player-facing coaching string
 *  phase        - 'setup' | 'active' | 'rest'
 *  fullBody     - whether torso + hips are visible enough for full-body exercises
 */
export function exerciseAnalyzer() {
  let count=0, origin=0, filtered=0, armed=false, last=-Infinity, reps=0;
  const FULL_BODY_INDICES = [11,12,23,24,25,26,27,28];
  const CORE_INDICES = [11,12,23,24];
  function visibility(points, idxs){
    const vis = idxs.map(i => points?.[i]?.visibility ?? 0).filter(v=>Number.isFinite(v));
    if(!vis.length) return 0;
    return vis.reduce((s,v)=>s+v,0)/vis.length;
  }
  function reset(){count=0;origin=0;filtered=0;armed=false;last=-Infinity;}
  return (landmarks, time)=>{
    const pts = landmarks || [];
    const conf = visibility(pts, CORE_INDICES);
    const fullBody = visibility(pts, FULL_BODY_INDICES) >= 0.6;
    const a=pts[12], b=pts[16], c=pts[11];
    const coreOk = [a,b,c].every(p=>p && p.visibility>=.75 && Number.isFinite(p.x)&&Number.isFinite(p.y));
    if(!coreOk){
      reset();
      return { event:'out_of_frame', confidence: conf, reps, phase:'setup',
        message: 'I can’t see your full body. Step back so your head, shoulders and hips are in frame.' };
    }
    const span=Math.hypot(a.x-c.x,a.y-c.y);
    if(span<.08){reset();return { event:'unreliable', confidence: conf, reps, phase:'setup',
      message: 'Landmarks too weak. Move closer to the camera and face it directly.'};}
    // Distance coaching based on shoulder span in normalized coordinates.
    if(span>0.42){
      reset();
      return { event:'too_close', confidence: conf, reps, phase:'setup',
        message: 'Move a little farther from the camera so your full body fits in frame.'};
    }
    if(span<0.10){
      reset();
      return { event:'too_far', confidence: conf, reps, phase:'setup',
        message: 'Move a little closer to the camera so I can track your movement.'};
    }
    const x=(b.x-a.x)/span;
    let phase='setup';
    if(count<24){
      if(count && Math.abs(x-origin/count)>.18)reset();
      origin+=x;count++;phase='calibrating';
      return { event:'calibrating', confidence: conf, reps, phase,
        message: 'Hold still for a moment while I calibrate to your position.'};
    }
    filtered=.7*filtered+.3*(x-origin/count);
    if(Math.abs(filtered)<.15)armed=true;
    if(armed && Math.abs(filtered)>.45 && time-last>900){
      armed=false;last=time;reps++;phase='active';
      return { event:'activate', confidence: conf, reps, phase,
        message: 'Rep counted. Return to the starting position for the next rep.'};
    }
    phase = armed ? 'active' : 'setup';
    const msg = Math.abs(filtered)>.3 ? 'Return to the starting position.'
      : (fullBody ? 'Good form — keep moving at a comfortable pace.'
        : 'I can see your upper body; step back slightly to show your hips too.');
    return { event:'tracking', confidence: conf, reps, phase, message: msg };
  };
}

// Seated, side-on game input. Measure the change relative to the player's
// neutral knee angle. A complete extension and return produces one event.
export function seatedExtensionTracker() {
  let baseline, samples = 0, extended = false, dwell = 0, previous = -Infinity;
  function clear() {
    baseline = undefined;
    samples = 0;
    extended = false;
    dwell = 0;
  }
  return (points, time) => {
    const joints = [24, 26, 28].map(index => points?.[index]);
    if (time - previous > 350 || time <= previous) clear();
    previous = time;
    if (!joints.every(p => p?.visibility >= .8 && Number.isFinite(p.x) && Number.isFinite(p.y))) {
      clear();
      return 'unreliable';
    }
    const [hip, knee, ankle] = joints;
    const ax = hip.x - knee.x, ay = hip.y - knee.y;
    const bx = ankle.x - knee.x, by = ankle.y - knee.y;
    const thigh = Math.hypot(ax, ay), shin = Math.hypot(bx, by);
    if (Math.min(thigh, shin) < .06) { clear(); return 'unreliable'; }
    const cosine = (ax * bx + ay * by) / (thigh * shin);
    const angle = Math.acos(Math.max(-1, Math.min(1, cosine))) * 180 / Math.PI;
    if (samples < 20) {
      if (samples && Math.abs(angle - baseline) > 8) clear();
      baseline = ((baseline ?? 0) * samples + angle) / ++samples;
      return 'calibrating';
    }
    const reached = extended ? angle <= baseline + 10 : angle >= baseline + 25;
    dwell = reached ? dwell + 1 : 0;
    if (dwell >= 3) {
      dwell = 0;
      extended = !extended;
      if (!extended) return 'activate';
    }
    return 'tracking';
  };
}
