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