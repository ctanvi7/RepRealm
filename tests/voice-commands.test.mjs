import test from 'node:test';
import assert from 'node:assert/strict';
import { matchVoiceCommand } from '../src/game/voiceCommands.mjs';

test('English gameplay commands are recognized without an LLM round-trip', () => {
  assert.equal(matchVoiceCommand("I'm ready"), 'ready');
  assert.equal(matchVoiceCommand('Wait a moment'), 'wait');
  assert.equal(matchVoiceCommand('pause the game'), 'pause');
  assert.equal(matchVoiceCommand('show me again'), 'repeat');\n  assert.equal(matchVoiceCommand('slow the demonstration'), 'slow');
  assert.equal(matchVoiceCommand('give me an easier exercise'), 'easier');
  assert.equal(matchVoiceCommand('what should I do next'), 'next');
  assert.equal(matchVoiceCommand('I need a break'), 'break');
  assert.equal(matchVoiceCommand('I feel dizzy'), 'pain');
});

test('supported native scripts have readiness, pause, accessibility and safety commands', () => {
  assert.equal(matchVoiceCommand('मैं तैयार हूँ', 'hi-IN'), 'ready');
  assert.equal(matchVoiceCommand('रुको', 'hi-IN'), 'wait');
  assert.equal(matchVoiceCommand('సులభమైన వ్యాయామం', 'te-IN'), 'easier');
  assert.equal(matchVoiceCommand('తల తిరుగుతోంది', 'te-IN'), 'pain');
  assert.equal(matchVoiceCommand('ಮತ್ತೆ ತೋರಿಸಿ', 'kn-IN'), 'repeat');
  assert.equal(matchVoiceCommand('ನನಗೆ ವಿರಾಮ ಬೇಕು', 'kn-IN'), 'break');
});

test('unrecognized text is passed through to contextual conversation', () => {
  assert.equal(matchVoiceCommand('Tell me about the floating islands', 'en-IN'), null);
});
