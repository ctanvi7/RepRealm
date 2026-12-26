import test from 'node:test';
import assert from 'node:assert/strict';
import { playSpeech } from '../src/game/speech.mjs';

class Clip extends EventTarget {
  paused = true;
  async play() { this.paused = false; }
  pause() { this.paused = true; }
}

test('rep narration replaces guidance and blocks competing speech until it ends', async () => {
  const guidance = new Clip();
  const rep = new Clip();
  const reply = new Clip();
  let interrupted = 0;
  guidance.addEventListener('speechinterrupted', () => interrupted++);
  await playSpeech(guidance);
  await playSpeech(rep, 1);
  assert.equal(guidance.paused, true);
  assert.equal(rep.paused, false);
  assert.equal(interrupted, 1);
  await assert.rejects(playSpeech(reply), {name: 'AbortError'});
  assert.equal(reply.paused, true);
  rep.pause();
  await playSpeech(reply);
  assert.equal(reply.paused, false);
});
