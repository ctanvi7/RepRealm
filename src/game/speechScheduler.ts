/**
 * Unified speech scheduler for NOVA.
 *
 * Priorities (higher number = higher priority, interrupts lower):
 *  1 Safety pause/stop
 *  2 Player-requested conversation
 *  3 Critical mission instructions
 *  4 Exercise coaching
 *  5 Mission completion and rewards
 *  6 Story narration
 *  7 Ambient dialogue
 *
 * The scheduler owns a single audio element so NOVA never overlaps herself.
 * While NOVA is speaking, a `novaSpeaking` flag is set so the STT/transcription
 * path can ignore NOVA's own audio and avoid feedback loops.
 */
export type SpeechPriority = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface SpeechRequest {
  id: string;
  text: string;
  language: string;
  priority: SpeechPriority;
  onStart?: () => void;
  onEnd?: () => void;
  canInterrupt?: boolean;
}

let current: SpeechRequest | null = null;
let audioEl: HTMLAudioElement | null = null;
let novaSpeaking = false;
let interruptRequested = false;
const queue: SpeechRequest[] = [];
let seq = 0;

let speakFn: ((req: SpeechRequest) => Promise<void>) | null = null;
let stopFn: (() => void) | null = null;

export function registerSpeech(
  speak: (req: SpeechRequest) => Promise<void>,
  stop: () => void,
) {
  speakFn = speak;
  stopFn = stop;
}

export function isNovaSpeaking() {
  return novaSpeaking;
}

export function enqueueSpeech(req: SpeechRequest) {
  const item: SpeechRequest = { ...req, id: req.id || `nova-${++seq}` };
  queue.push(item);
  queue.sort((a, b) => b.priority - a.priority || a.id.localeCompare(b.id));
  void processQueue();
  return item.id;
}

/** Player barge-in: stop current NOVA speech so the player can be heard. */
export function bargeIn() {
  interruptRequested = true;
  if (audioEl) {
    try {
      audioEl.pause();
      audioEl.currentTime = 0;
    } catch {}
  }
  if (stopFn) stopFn();
  clearCurrent();
  flushQueue();
}

function flushQueue() {
  queue.length = 0;
}

async function processQueue() {
  if (!speakFn || current || queue.length === 0) return;
  const next = queue.shift()!;
  current = next;
  novaSpeaking = true;
  interruptRequested = false;
  next.onStart?.();
  try {
    await speakFn(next);
  } catch {
    // Speech failed; move on.
  } finally {
    if (interruptRequested) {
      interruptRequested = false;
      clearCurrent();
      void processQueue();
      return;
    }
    clearCurrent();
    next.onEnd?.();
    void processQueue();
  }
}

function clearCurrent() {
  current = null;
  novaSpeaking = false;
  audioEl = null;
}

/**
 * Play a URL/base64 audio blob through the scheduler. Returns when playback
 * ends or is interrupted. Caller provides the actual fetch/play via speakFn.
 */
export function createAudioPlayer(src: string): HTMLAudioElement {
  const el = new Audio(src);
  audioEl = el;
  return el;
}

export function getCurrentSpeech() {
  return current;
}
