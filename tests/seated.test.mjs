import test from 'node:test';
import assert from 'node:assert/strict';
import {seatedExtensionTracker} from '../src/motion.mjs';

test('seated input counts a full cycle once and discards cycles interrupted by occlusion', () => {
  const detect = seatedExtensionTracker();
  let time = 0;
  function pose(raised, repeats) {
    const points = [];
    for (const [id,x,y] of [[24,.3,.5],[26,.5,.5],[28,raised?.7:.5,raised?.5:.7]]) {
      points[id] = {x,y,visibility:1};
    }
    return Array.from({length:repeats}, () => detect(points,time+=70));
  }
  assert.ok(pose(false,20).every(v => v === 'calibrating'));
  assert.ok(!pose(true,20).includes('activate'));
  assert.equal(pose(false,15).filter(v=>v==='activate').length,1);
  pose(true,4);
  assert.equal(detect([],time+=70),'unreliable');
  assert.ok(!pose(false,25).includes('activate'));
});
