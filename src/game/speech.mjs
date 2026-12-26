let active = null;

export async function playSpeech(audio, priority = 0) {
  if (active?.audio !== audio && active && !active.audio.paused && active.priority > priority) {
    throw new DOMException('Another utterance has priority.', 'AbortError');
  }
  if (active && active.audio !== audio) {
    const previous = active.audio;
    previous.pause();
    previous.dispatchEvent(new Event('speechinterrupted'));
  }
  const playback = { audio, priority };
  active = playback;
  try {
    await audio.play();
    if (active !== playback) throw new DOMException('Narration was interrupted.', 'AbortError');
  } catch (error) {
    if (active === playback) active = null;
    throw error;
  }
}

export function isSpeechPlaying() {
  return Boolean(active && !active.audio.paused && !active.audio.ended);
}
