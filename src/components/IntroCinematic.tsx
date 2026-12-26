import React, { useEffect, useState } from 'react';
import { ArrowRight, Pause, Play, Sparkles, X } from 'lucide-react';
import { soundEngine } from '../game/audio';
import { getApiBase } from '../game/apiBase';
import { LanguageCode, useGameStore } from '../state/gameStore';

const STORY_BEATS: Record<LanguageCode, Array<{ title: string; body: string }>> = {
  'en-IN': [
    { title: 'The Floating Kingdoms', body: 'Long ago, the sky realms were bound together by Vitalis — a luminous energy that lit every bridge, crystal, and hearth.' },
    { title: 'The Silence', body: 'Vitalis vanished. Bridges collapsed, crystals went dormant, and the kingdoms fell into disconnection.' },
    { title: 'The Last Realm Guardian', body: 'You are the final Guardian of Dawn Atoll. Every real-world movement you make generates Vitalis, restoring the kingdom one workout at a time.' },
    { title: 'Your First Task', body: "The ancient waygate at the island's edge lies dormant. Awaken it, and your adventure begins." },
  ],
  'hi-IN': [
    { title: 'आकाश में तैरते राज्य', body: 'बहुत समय पहले, Vitalis नाम की दिव्य ऊर्जा ने आकाश के सभी राज्यों को जोड़े रखा था। उसी से हर पुल, क्रिस्टल और दीपक रोशन रहता था।' },
    { title: 'खामोशी', body: 'Vitalis गायब हो गया। पुल टूट गए, क्रिस्टल बुझ गए और राज्य एक-दूसरे से कट गए।' },
    { title: 'अंतिम रक्षक', body: 'आप Dawn Atoll के अंतिम रक्षक हैं। आपकी हर वास्तविक गतिविधि Vitalis ऊर्जा बनाती है और धीरे-धीरे इस राज्य को फिर से जीवंत करती है।' },
    { title: 'आपका पहला लक्ष्य', body: 'द्वीप के किनारे का प्राचीन द्वार निष्क्रिय पड़ा है। उसे जगाइए और अपना सफर शुरू कीजिए।' },
  ],
  'te-IN': [
    { title: 'ఆకాశంలో తేలియాడే రాజ్యాలు', body: 'చాలా కాలం క్రితం, Vitalis అనే ప్రకాశవంతమైన శక్తి ఆకాశ రాజ్యాలన్నింటినీ కలిపి ఉంచేది. ప్రతి వంతెన, స్ఫటికం, దీపం దాని వెలుగుతో మెరిసేవి.' },
    { title: 'నిశ్శబ్దం', body: 'Vitalis అదృశ్యమైంది. వంతెనలు కూలిపోయాయి, స్ఫటికాలు వెలుతురు కోల్పోయాయి, రాజ్యాల మధ్య అనుబంధం తెగిపోయింది.' },
    { title: 'చివరి రాజ్య రక్షకుడు', body: 'మీరు Dawn Atoll యొక్క చివరి రక్షకులు. మీరు చేసే ప్రతి నిజమైన శారీరక కదలిక Vitalis శక్తిని సృష్టించి ఈ రాజ్యాన్ని మళ్లీ జీవంతో నింపుతుంది.' },
    { title: 'మీ మొదటి లక్ష్యం', body: 'ద్వీపం అంచున ఉన్న పురాతన ద్వారం నిద్రాణంగా ఉంది. దాన్ని మేల్కొలిపి మీ సాహసయాత్రను ప్రారంభించండి.' },
  ],
  'kn-IN': [
    { title: 'ಆಕಾಶದಲ್ಲಿ ತೇಲುವ ರಾಜ್ಯಗಳು', body: 'ಬಹಳ ಹಿಂದೆಯೇ, Vitalis ಎಂಬ ಪ್ರಕಾಶಮಾನ ಶಕ್ತಿ ಆಕಾಶದ ರಾಜ್ಯಗಳನ್ನು ಒಂದಾಗಿ ಕೊಂಡಿತ್ತು. ಪ್ರತಿಯೊಂದು ಸೇತುವೆ, ಸ್ಫಟಿಕ ಮತ್ತು ದೀಪವೂ ಅದರ ಬೆಳಕಿನಿಂದ ಹೊಳೆಯುತ್ತಿತ್ತು.' },
    { title: 'ಮೌನ', body: 'Vitalis ಕಣ್ಮರೆಯಾಯಿತು. ಸೇತುವೆಗಳು ಕುಸಿದವು, ಸ್ಫಟಿಕಗಳು ನಂದಿದವು ಮತ್ತು ರಾಜ್ಯಗಳ ನಡುವಿನ ಸಂಪರ್ಕ ಕಡಿದುಹೋಯಿತು.' },
    { title: 'ಕೊನೆಯ ರಾಜ್ಯ ರಕ್ಷಕ', body: 'ನೀವು Dawn Atoll‌ನ ಕೊನೆಯ ರಕ್ಷಕರು. ನಿಮ್ಮ ಪ್ರತಿಯೊಂದು ನೈಜ ಚಲನೆಯೂ Vitalis ಶಕ್ತಿಯನ್ನು ಸೃಷ್ಟಿಸಿ ಈ ರಾಜ್ಯವನ್ನು ಮತ್ತೆ ಜೀವಂತಗೊಳಿಸುತ್ತದೆ.' },
    { title: 'ನಿಮ್ಮ ಮೊದಲ ಗುರಿ', body: 'ದ್ವೀಪದ ಅಂಚಿನಲ್ಲಿರುವ ಪುರಾತನ ದ್ವಾರ ನಿಷ್ಕ್ರಿಯವಾಗಿದೆ. ಅದನ್ನು ಎಚ್ಚರಿಸಿ ನಿಮ್ಮ ಸಾಹಸವನ್ನು ಆರಂಭಿಸಿ.' },
  ],
};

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

  const beats = STORY_BEATS[language];
  const beat = beats[index];
  const last = index === beats.length - 1;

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
