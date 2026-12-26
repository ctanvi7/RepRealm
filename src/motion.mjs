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
  }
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
