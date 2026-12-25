import React, { useEffect, useState } from 'react';
import { ArrowRight, Pause, Play, Sparkles, X } from 'lucide-react';
import { soundEngine } from '../game/audio';
import { getApiBase } from '../game/apiBase';
import { useGameStore } from '../state/gameStore';

const STORY_BEATS = [
  {
    title: 'The Floating Kingdoms',
    body: 'Long ago, the sky realms were bound together by Vitalis — a luminous energy that lit every bridge, crystal, and hearth.',
  },
  {
    title: 'The Silence',
    body: 'Vitalis vanished. Bridges collapsed, crystals went dormant, and the kingdoms fell into disconnection.',
  },
  {
    title: 'The Last Realm Guardian',
    body: 'You are the final Guardian of Dawn Atoll. Every real-world movement you make generates Vitalis, restoring the kingdom one workout at a time.',
  },
  {
    title: 'Your First Task',
    body: 'The ancient waygate at the island\'s edge lies dormant. Awaken it, and your adventure begins.',
  },
];

export default function IntroCinematic() {
  const {
    language,
    token,
    sarvamAvailable,
    setOverlay,
    completeIntroCinematic,
    declineMission,
  } = useGameStore();

  const [index, setIndex] = useState(0);
  const [speaking, setSpeaking] = useState(false);
  const [voiceNote, setVoiceNote] = useState('');

  const beat = STORY_BEATS[index];
  const last = index === STORY_BEATS.length - 1;

  const speak = async () => {
    setSpeaking(true);
    soundEngine.setDucked(true);
    try {
      const apiBase = getApiBase();
      const endpoint = token ? `${apiBase}/voice/speak` : `${apiBase}/guest/voice/speak`;
      const headers: Record<string, string> = { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) };
      const res = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify({ text: `${beat.title}. ${beat.body}`, language }),
      });
      if (!res.ok) throw new Error('Narration unavailable.');
      const data = await res.json();
      const audio = new Audio(`data:audio/wav;base64,${data.audio}`);
      audio.onended = () => { soundEngine.setDucked(false); setSpeaking(false); };
      await audio.play();
    } catch {
      setVoiceNote('Live Sarvam narration is not configured. Read the story below and continue.');
      soundEngine.setDucked(false);
      setSpeaking(false);
    }
  };

  useEffect(() => {
    // Auto-narrate the opening beat when the cinematic begins.
    if (index === 0 && (sarvamAvailable || token)) {
      void speak();
    }
  }, [index, language, token, sarvamAvailable]);

  const next = () => {
    setSpeaking(false);
    if (last) {
      soundEngine.playUiClick();
      completeIntroCinematic();
    } else {
      setIndex(i => i + 1);
      if (sarvamAvailable || token) void speak();
    }
  };

  return (
    <div className="overlay-backdrop" role="dialog" aria-modal="true" aria-label="Realm Introduction">
      <div className="glass-modal" style={{ width: 'min(700px, 92vw)', maxHeight: '85dvh', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', padding: '2rem 1.5rem' }}>
          <div className="intro-beat" style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '1rem' }}>
          <span className="modal-eyebrow" style={{ color: '#f5cc78' }}>VITALIS STORY · BEAT {index + 1} OF {STORY_BEATS.length}</span>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(1.5rem, 4vw, 2rem)', margin: 0, color: '#fff6de' }}>{beat.title}</h2>
          <p style={{ margin: 0, fontSize: '1rem', lineHeight: 1.6, color: 'var(--muted)', maxWidth: 520 }}>{beat.body}</p>
          {voiceNote && <p style={{ marginTop: '0.8rem', fontSize: '0.8rem', color: '#ffd591' }}>{voiceNote}</p>}
        </div>

         <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', justifyContent: 'center', marginTop: '0.5rem' }}>
          {!speaking && (
            <button className="ghost-btn" onClick={speak} aria-label="Narrate this beat">
              {sarvamAvailable ? <Play size={15} /> : <Sparkles size={15} />}
              <span style={{ marginLeft: '0.4rem', fontSize: '0.75rem' }}>{sarvamAvailable ? 'Nova Narrate' : 'Story'}</span>
            </button>
          )}
          {speaking && (
            <button className="ghost-btn" onClick={() => { setSpeaking(false); soundEngine.setDucked(false); }} aria-label="Pause narration">
              <Pause size={15} />               <span style={{ marginLeft: '0.4rem', fontSize: '0.75rem' }}>Pause</span>
            </button>
          )}
          {!last && (
            <button className="gold-btn" onClick={next}>
              <span style={{ marginRight: '0.4rem' }}>Continue</span> <ArrowRight size={15} />
            </button>
          )}
          {last && (
            <button className="gold-btn is-lg" onClick={next}>
              Enter Dawn Atoll <ArrowRight size={15} />
            </button>
          )}
          <button className="ghost-btn" onClick={() => { setOverlay(null); declineMission(); }} style={{ marginLeft: '0.5rem' }}>
            <X size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}
