import { playSpeech } from '../game/speech.mjs';
import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play, SkipForward } from 'lucide-react';
import { playerBus, triggerCameraCue } from '../game/playerBus';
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


const SHOTS: Array<{target: [number, number, number]; offset: [number, number, number]}> = [
  { target: [1, 1, 0], offset: [12, 9, 20] },
  { target: [4, 0.5, -1], offset: [1, 4, 11] },
  { target: [-4, 1.5, -1.6], offset: [-5, 4, 7] },
  { target: [-4, 1.7, -1.6], offset: [-2, 2, 5] },
];

const WELCOME: Record<LanguageCode, string> = {
  'en-IN': 'Welcome to RepRealm. I’m NOVA, your guardian. Your movements can restore these islands. Tell me how you’d like to play, or skip the profile and explore.',
  'hi-IN': 'RepRealm में स्वागत है। मैं NOVA हूँ, आपकी रक्षक। आपकी गतिविधियों से ये द्वीप फिर जीवंत हो सकते हैं। अपनी पसंद बताइए या प्रोफ़ाइल छोड़कर आगे बढ़िए।',
  'te-IN': 'RepRealm కి స్వాగతం. నేను మీ రక్షకురాలు NOVA. మీ కదలికలు ఈ ద్వీపాలను పునరుద్ధరిస్తాయి. మీకు ఎలా ఆడాలో చెప్పండి లేదా ప్రొఫైల్ దాటవేయండి.',
  'kn-IN': 'RepRealm ಗೆ ಸ್ವಾಗತ. ನಾನು ನಿಮ್ಮ ರಕ್ಷಕಿ NOVA. ನಿಮ್ಮ ಚಲನೆಗಳು ಈ ದ್ವೀಪಗಳನ್ನು ಪುನರುಜ್ಜೀವನಗೊಳಿಸುತ್ತವೆ. ನಿಮ್ಮ ಆಯ್ಕೆಗಳನ್ನು ತಿಳಿಸಿ ಅಥವಾ ಪ್ರೊಫೈಲ್ ಬಿಟ್ಟು ಮುಂದೆ ಸಾಗಿರಿ.',
};
const WELCOME_BEATS = Object.fromEntries(
  Object.entries(WELCOME).map(([code, body]) => [code, { title: 'NOVA', body }]),
) as Record<LanguageCode, { title: string; body: string }>;

export default function IntroCinematic({ welcome = false }: { welcome?: boolean }) {
  const { language, token, completeIntroCinematic, completeWelcome, graphics } = useGameStore();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [voiceUnavailable, setVoiceUnavailable] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const pausedRef = useRef(false);
  const beat = welcome ? WELCOME_BEATS[language] : STORY_BEATS[language][index];
  const finishStory = welcome ? completeWelcome : completeIntroCinematic;

  useEffect(() => {
    if (graphics.reducedMotion) return;
    const shot = SHOTS[index];
    triggerCameraCue(shot.target, shot.offset, Infinity);
    const cue = playerBus.camCue;
    return () => { if (playerBus.camCue === cue) playerBus.camCue = null; };
  }, [index, graphics.reducedMotion]);

  useEffect(() => {
    const request = new AbortController();
    let remaining = Math.max(5200, Array.from(beat.body).length * 34);
    let audio: HTMLAudioElement | null = null;
    let waiting = true;
    let finished = false;
    let lastTick = performance.now();
    const advance = () => {
      if (finished) return;
      finished = true;
      if (!welcome && index + 1 < SHOTS.length) setIndex(index + 1);
      else finishStory();
    };
    const fallback = () => {
      if (request.signal.aborted) return;
      clearTimeout(deadline);
      audio?.pause();
      audio = null;
      audioRef.current = null;
      soundEngine.setDucked(false);
      waiting = false;
      setVoiceUnavailable(true);
    };
    setVoiceUnavailable(false);
    const tick = window.setInterval(() => {
      const now = performance.now();
      if (!pausedRef.current && !waiting && !audio && !document.hidden) remaining -= now - lastTick;
      lastTick = now;
      if (remaining <= 0) advance();
    }, 80);
    const deadline = window.setTimeout(() => {
      if (waiting) { fallback(); request.abort(); }
    }, 6500);

    const endpoint = token ? 'voice/speak' : 'guest/voice/speak';
    void fetch(`${getApiBase()}/${endpoint}`, {
      method: 'POST',
      signal: request.signal,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({ text: beat.body, language }),
    }).then(async response => {
      if (!response.ok) throw new Error('Narration unavailable');
      const { audio: encoded } = await response.json();
      if (request.signal.aborted) return;
      if (typeof encoded !== 'string' || !encoded) throw new Error('Narration missing');
      audio = new Audio(`data:audio/wav;base64,${encoded}`);
      audioRef.current = audio;
      audio.onplaying = () => { waiting = false; clearTimeout(deadline); soundEngine.setDucked(true); };
      audio.onended = advance;
      audio.onerror = fallback;
      if (pausedRef.current) { waiting = false; clearTimeout(deadline); }
      else await playSpeech(audio, 2);
    }).catch(fallback);

    return () => {
      request.abort();
      window.clearInterval(tick);
      window.clearTimeout(deadline);
      if (audio) {
        audio.onended = null;
        audio.onplaying = null;
        audio.onerror = null;
        audio.pause();
      }
      audioRef.current = null;
      soundEngine.setDucked(false);
    };
  }, [beat, index, language, token, welcome, finishStory]);

  const togglePause = () => {
    const next = !pausedRef.current;
    pausedRef.current = next;
    setPaused(next);
    if (next) {
      audioRef.current?.pause();
      soundEngine.setDucked(false);
    } else {
      const audio = audioRef.current;
      if (audio) void playSpeech(audio, 2).catch(() => audio.dispatchEvent(new Event('error')));
    }
  };

  return (
    <section className={`story-film story-shot-${index}${paused ? ' story-paused' : ''}`}
      role="dialog" aria-modal="true" aria-label={welcome ? 'NOVA Welcome' : 'Realm Introduction'}>
      <div className="story-grade" aria-hidden="true" />
      <div key={index} className="story-light" aria-hidden="true">
        {Array.from({ length: 12 }, (_, mote) => (
          <i key={mote} style={{ '--mote': mote } as React.CSSProperties} />
        ))}
      </div>
      <div className="story-caption" key={beat.title} aria-live="polite">
        <h2>{beat.title}</h2>
        <p>{beat.body}</p>
        {voiceUnavailable && <small>Narration unavailable</small>}
      </div>
      <div className="story-tools">
        {!welcome && <div className="story-chapters" aria-label={`Scene ${index + 1} of ${SHOTS.length}`}>
          {SHOTS.map((_, shot) => <i key={shot} className={shot <= index ? 'lit' : ''} />)}
        </div>}
        <button className="ghost-btn" onClick={togglePause}>
          {paused ? <Play size={15} /> : <Pause size={15} />}{paused ? 'Resume story' : 'Pause story'}
        </button>
        <button className="ghost-btn" onClick={finishStory}><SkipForward size={15} /> {welcome ? 'Skip welcome' : 'Skip story'}</button>
      </div>
    </section>
  );
}
