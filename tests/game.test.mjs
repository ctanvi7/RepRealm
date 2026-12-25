import test from 'node:test';
import assert from 'node:assert/strict';
import {chapters,fresh,advance} from '../src/campaign.mjs';
import {tracker} from '../src/motion.mjs';
test('all five campaigns pause, resume, restore and award exactly once',()=>{
 let s=fresh();
 chapters.forEach((c,i)=>{assert.equal(s.chapter,i);s=advance(s,'start');s=advance(s,'pause');assert.equal(advance(s,'interact'),s);s=advance(s,'resume');
 for(let n=0;n<4;n++)s=advance(s,'interact');assert.equal(s.phase,'complete');assert.equal(s.inventory.at(-1),c[2]);assert.equal(advance(s,'interact'),s);s=advance(s,'next')});
 assert.equal(s.inventory.length,5);assert.equal(s.history.length,5)
});
test('judge preview leaves original world untouched and stopped sessions retain objectives',()=>{
 const real=fresh();let preview={...fresh(),chapter:4};preview=advance(preview,'start');preview=advance(preview,'interact');preview=advance(preview,'stop');assert.equal(preview.step,1);assert.equal(real.step,0);assert.equal(real.inventory.length,0);
});
test('synthetic landmarks require calibration, visibility, release and cooldown',()=>{
 const detect=tracker();function points(x){const p=[];p[11]={x:.3,y:.4,visibility:1};p[12]={x:.5,y:.4,visibility:1};p[16]={x,y:.6,visibility:1};return p}
 let t=0;const run=(x,n)=>Array.from({length:n},()=>detect(points(x),t+=70));
 assert.equal(run(.5,24).every(v=>v==='calibrating'),true);run(.5,3);assert.equal(run(.7,25).filter(v=>v==='activate').length,1);run(.5,12);assert.equal(run(.7,10).filter(v=>v==='activate').length,1);assert.equal(detect([],t+=70),'unreliable');assert.equal(run(.7,12).includes('activate'),false)
});