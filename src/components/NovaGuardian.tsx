import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Sparkles, Volume2 } from 'lucide-react';
import { getApiBase } from '../game/apiBase';
import { DAWN_ATOLL_MISSIONS } from '../game/data';
import { playerBus } from '../game/playerBus';
import { LanguageCode, useGameStore } from '../state/gameStore';
import { soundEngine } from '../game/audio';

const LANGUAGES: Array<{ code: LanguageCode; native: string; english: string }> = [
  { code: 'en-IN', native: 'English', english: 'English' },
  { code: 'hi-IN', native: 'हिन्दी', english: 'Hindi' },
  { code: 'te-IN', native: 'తెలుగు', english: 'Telugu' },
  { code: 'kn-IN', native: 'ಕನ್ನಡ', english: 'Kannada' },
];

const INTRO: Record<LanguageCode, string> = {
  'en-IN': "Welcome, Guardian. I'm NOVA, and I'll guide you through the Floating Kingdoms. Together, we'll bring this world back to life.",
  'hi-IN': 'स्वागत है, Guardian। मैं NOVA हूँ। मैं Floating Kingdoms में आपका मार्गदर्शन करूँगी। आइए, इस दुनिया को फिर से जीवंत करें।',
  'te-IN': 'స్వాగతం Guardian. నేను NOVA. Floating Kingdoms లో మీకు మార్గనిర్దేశం చేస్తాను. కలిసి ఈ ప్రపంచాన్ని మళ్లీ జీవంతో నింపుదాం.',
  'kn-IN': 'ಸ್ವಾಗತ Guardian. ನಾನು NOVA. Floating Kingdoms ನಲ್ಲಿ ನಿಮಗೆ ಮಾರ್ಗದರ್ಶನ ನೀಡುತ್ತೇನೆ. ಈ ಲೋಕಕ್ಕೆ ಮತ್ತೆ ಜೀವ ತುಂಬೋಣ.',
};

type Mood = 'idle' | 'listening' | 'thinking' | 'speaking' | 'offline';

export default function NovaGuardian() {
  const language = useGameStore((s) => s.language);
  const setLanguage = useGameStore((s) => s.setLanguage);
  const sarvamAvailable = useGameStore((s) => s.sarvamAvailable);
  const setSarvamAvailable = useGameStore((s) => s.setSarvamAvailable);
  const [stage, setStage] = useState<'language' | 'consent' | 'ready'>(
    () => localStorage.getItem('reprealm.nova.onboarded.v1') ? 'ready' : 'language',
  );
  const [mood, setMood] = useState<Mood>('idle');
  const [muted, setMuted] = useState(false);
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const [status, setStatus] = useState('Choose your language to meet NOVA.');
  const [subtitle, setSubtitle] = useState('');
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const frameRef = useRef<number>(0);
  const speechStartedRef = useRef(false);
  const lastVoiceRef = useRef(0);
  const bargeStartedRef = useRef(0);
  const busyRef = useRef(false);
  const aliveRef = useRef(true);
  const sequenceRef = useRef(0);
  const apiBase = getApiBase();

  const call = useCallback(async (path: string, body: unknown, form = false) => {
    const response = await fetch(`${apiBase}/guest/voice/${path}`, {
      method: 'POST',
      headers: form ? {} : { 'Content-Type': 'application/json' },
      body: form ? body as FormData : JSON.stringify(body),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(typeof data.detail === 'string' ? data.detail : `NOVA service unavailable (${response.status})`);
    return data;
  }, [apiBase]);

  const stopAudio = useCallback(() => {
    sequenceRef.current += 1;
    audioRef.current?.pause();
    audioRef.current = null;
    soundEngine.setDucked(false);
    playerBus.novaMood = mutedRef.current ? 'idle' : 'listening';
    setMood(mutedRef.current ? 'idle' : 'listening');
  }, [muted]);

  const speak = useCallback(async (text: string) => {
    if (!text || mutedRef.current) return;
    const seq = ++sequenceRef.current;
    setSubtitle(text);
    setMood('speaking');
    playerBus.novaMood = 'speaking';
    soundEngine.setDucked(true);
    try {
      const data = await call('speak', { text, language });
      if (!aliveRef.current || seq !== sequenceRef.current) return;
      const audio = new Audio(`data:audio/wav;base64,${data.audio}`);
      audioRef.current = audio;
      audio.onended = () => {
        if (seq !== sequenceRef.current) return;
        audioRef.current = null;
        soundEngine.setDucked(false);
        setMood(muted ? 'idle' : 'listening');
        playerBus.novaMood = muted ? 'idle' : 'listening';
      };
      await audio.play();
    } catch (error) {
      soundEngine.setDucked(false);
      setMood('offline');
      setStatus(error instanceof Error ? error.message : 'NOVA voice is unavailable.');
    }
  }, [call, language, muted]);

  const handleTurn = useCallback(async (blob: Blob) => {
    if (!aliveRef.current || busyRef.current || mutedRef.current || blob.size === 0) return;
    busyRef.current = true;
    setMood('thinking');
    playerBus.novaMood = 'thinking';
    const started = performance.now();
    try {
      const form = new FormData();
      form.append('file', blob, 'nova-turn.webm');
      form.append('language', language);
      const transcript = await call('listen', form, true);
      const text = String(transcript.text || '').trim();
      if (!text) return;
      setSubtitle(text);
      const state = useGameStore.getState();
      const active = state.preview || state.world;
      const context = {
        player: { x: playerBus.x, y: playerBus.y, z: playerBus.z, yaw: playerBus.yaw },
        nearbyLandmark: playerBus.nearbyLabel,
        chapter: active.chapter,
        missionStep: active.step,
        missionPhase: state.missionPhase,
        objective: DAWN_ATOLL_MISSIONS[active.step]?.title || 'Dawn Atoll restored',
        worldPhase: active.phase,
        restorationPercent: state.kingdomRestoration,
        vitalis: state.vitalis,
        xp: state.xp,
        energy: state.energy,
        unlockedRegions: state.unlockedRegions,
        completedMissionIds: state.completedMissionIds,
        cameraMode: state.inputMode,
        cameraTracking: state.inputMode === 'camera' ? 'camera mode selected; tracking status not inferred' : 'keyboard mode',
        language,
      };
      const decision = await call('command', {
        text, language, phase: active.phase, objective: String(context.objective),
        context,
        history: state.novaMessages.slice(-8).map((message) => ({
          role: message.role === 'player' ? 'user' : 'assistant',
          content: message.text,
        })),
      });
      const actionReply = decision.tool ? state.executeNovaTool(decision) : '';
      const reply = typeof decision.reply === 'string' && decision.reply.trim()
        ? decision.reply.trim()
        : actionReply;
      setSubtitle(reply);
      setStatus(`Sarvam response · ${Math.round(performance.now() - started)} ms`);
      state.pushNovaMessage({ role: 'player', text, language });
      state.pushNovaMessage({ role: 'nova', text: reply, language, action: decision.tool, live: true });
      await speak(reply);
    } catch (error) {
      setMood('offline');
      playerBus.novaMood = 'idle';
      setStatus(error instanceof Error ? error.message : 'Voice turn failed. You can continue playing.');
    } finally {
      busyRef.current = false;
      if (aliveRef.current && !audioRef.current) {
        setMood(muted ? 'idle' : 'listening');
        playerBus.novaMood = muted ? 'idle' : 'listening';
      }
    }
  }, [call, language, muted, speak]);

  const requestProactive = useCallback(async (prompt: string) => {
    if (!sarvamAvailable || !streamRef.current || mutedRef.current || busyRef.current) return;
    busyRef.current = true;
    try {
      const state = useGameStore.getState();
      const active = state.preview || state.world;
      const context = {
        player: { x: playerBus.x, y: playerBus.y, z: playerBus.z, yaw: playerBus.yaw },
        nearbyLandmark: playerBus.nearbyLabel,
        chapter: active.chapter,
        missionStep: active.step,
        missionPhase: state.missionPhase,
        objective: DAWN_ATOLL_MISSIONS[active.step]?.title || 'Dawn Atoll restored',
        worldPhase: active.phase,
        restorationPercent: state.kingdomRestoration,
        vitalis: state.vitalis,
        xp: state.xp,
        energy: state.energy,
        unlockedRegions: state.unlockedRegions,
        completedMissionIds: state.completedMissionIds,
        language,
      };
      const result = await call('command', {
        text: prompt,
        language,
        phase: active.phase,
        objective: String(context.objective),
        context,
        history: state.novaMessages.slice(-6).map((message) => ({
          role: message.role === 'player' ? 'user' : 'assistant',
          content: message.text,
        })),
      });
      if (typeof result.reply === 'string' && result.reply.trim() && aliveRef.current) {
        setSubtitle(result.reply.trim());
        await speak(result.reply.trim());
      }
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'NOVA could not prepare guidance.');
    } finally {
      busyRef.current = false;
    }
  }, [call, language, sarvamAvailable, speak]);

  useEffect(() => {
    let lastEventAt = 0;
    return useGameStore.subscribe((state, previous) => {
      const now = Date.now();
      if (now - lastEventAt < 4500 || !streamRef.current || mutedRef.current) return;
      if (state.missionPhase === 'introducing' && previous.missionPhase !== 'introducing') {
        lastEventAt = now;
        void requestProactive('A new story mission is being introduced. Welcome the Guardian, briefly explain the verified current objective, and invite them to follow the glowing landmark. Speak naturally in the selected language. Do not claim anything has been completed.');
      } else if (state.world.step > previous.world.step) {
        lastEventAt = now;
        void requestProactive('The player has just completed the current mission and the game state has advanced. Congratulate them briefly, describe only the newly verified world progress, and gently point them toward the next objective if one remains. Speak naturally in the selected language.');
      }
    });
  }, [requestProactive]);

  const beginListening = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      streamRef.current = stream;
      await audioContextRef.current?.close().catch(() => {});
      const context = new AudioContext();
      audioContextRef.current = context;
      const source = context.createMediaStreamSource(stream);
      const analyser = context.createAnalyser();
      analyser.fftSize = 1024;
      source.connect(analyser);
      analyserRef.current = analyser;
      setStage('ready');
      localStorage.setItem('reprealm.nova.onboarded.v1', '1');
      localStorage.setItem('reprealm.nova.mic-consent.v1', '1');
      setStatus('NOVA is here. Speak naturally; pause briefly when you finish.');
      await speak(INTRO[language]);
      const data = new Uint8Array(analyser.fftSize);
      const tick = () => {
        if (!aliveRef.current || mutedRef.current || !streamRef.current) return;
        analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i += 1) {
          const value = (data[i] - 128) / 128;
          sum += value * value;
        }
        const rms = Math.sqrt(sum / data.length);
        const now = performance.now();
        if (audioRef.current && rms > 0.12) {
          if (!bargeStartedRef.current) bargeStartedRef.current = now;
          else if (now - bargeStartedRef.current > 350) {
            stopAudio();
            bargeStartedRef.current = 0;
          }
        } else {
          bargeStartedRef.current = 0;
        }
        const recorder = recorderRef.current;
        if (!audioRef.current && !busyRef.current && rms > 0.035) {
          lastVoiceRef.current = now;
          if (!speechStartedRef.current && typeof MediaRecorder !== 'undefined') {
            const mime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus') ? 'audio/webm;codecs=opus' : '';
            const nextRecorder = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
            recorderRef.current = nextRecorder;
            chunksRef.current = [];
            nextRecorder.ondataavailable = (event) => { if (event.data.size) chunksRef.current.push(event.data); };
            nextRecorder.onstop = () => {
              const blob = new Blob(chunksRef.current, { type: nextRecorder.mimeType || 'audio/webm' });
              void handleTurn(blob);
            };
            nextRecorder.start();
            speechStartedRef.current = true;
            setMood('listening');
            playerBus.novaMood = 'listening';
          }
        }
        if (speechStartedRef.current && rms > 0.025) lastVoiceRef.current = now;
        if (speechStartedRef.current && now - lastVoiceRef.current > 1050) {
          speechStartedRef.current = false;
          if (recorderRef.current?.state === 'recording') recorderRef.current.stop();
        }
        frameRef.current = requestAnimationFrame(tick);
      };
      frameRef.current = requestAnimationFrame(tick);
    } catch {
      setStatus('Microphone permission was not granted. You can still explore; enable NOVA voice later in settings.');
      setStage('ready');
      localStorage.setItem('reprealm.nova.onboarded.v1', '1');
      setMood('offline');
    }
  }, [handleTurn, language, muted, speak, stopAudio]);

  useEffect(() => {
    aliveRef.current = true;
    fetch(`${apiBase}/health`).then((r) => r.json()).then((data) => {
      setSarvamAvailable(Boolean(data.sarvam_configured));
      if (!data.sarvam_configured) setStatus('Sarvam is not configured on this server. Voice is unavailable; gameplay remains available.');
    }).catch(() => { setSarvamAvailable(false); setStatus('Cannot reach the Sarvam service. Gameplay remains available.'); });
    const saved = localStorage.getItem('reprealm.language.v1') as LanguageCode | null;
    if (saved && LANGUAGES.some((item) => item.code === saved)) setLanguage(saved);
    if (stage === 'ready' && localStorage.getItem('reprealm.nova.mic-consent.v1') === '1' && !streamRef.current) {
      void beginListening();
    }
    return () => {
      aliveRef.current = false;
      cancelAnimationFrame(frameRef.current);
      if (recorderRef.current?.state === 'recording') recorderRef.current.stop();
      streamRef.current?.getTracks().forEach((track) => track.stop());
      void audioContextRef.current?.close();
      audioRef.current?.pause();
      soundEngine.setDucked(false);
      playerBus.novaMood = 'idle';
    };
  }, [apiBase, setLanguage, setSarvamAvailable]);

  useEffect(() => {
    if (muted) {
      cancelAnimationFrame(frameRef.current);
      if (recorderRef.current?.state === 'recording') recorderRef.current.stop();
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      void audioContextRef.current?.close();
      audioContextRef.current = null;
      stopAudio();
    }
  }, [muted, stopAudio]);

  const chooseLanguage = (code: LanguageCode) => {
    setLanguage(code);
    localStorage.setItem('reprealm.language.v1', code);
    setStage('consent');
  };

  return (
    <>
      {stage !== 'ready' && (
        <div className="nova-onboarding" role="dialog" aria-modal="true" aria-label="Meet NOVA">
          <div className="nova-onboarding-card">
            <div className="nova-guardian-mark"><Sparkles size={28} /></div>
            <span className="modal-eyebrow">THE FLOATING KINGDOMS · YOUR GUARDIAN</span>
            <h1>{stage === 'language' ? 'Choose your voice' : 'Meet NOVA'}</h1>
            {stage === 'language' ? (
              <>
                <p>Choose the language for your adventure. You can change it later.</p>
                <div className="nova-language-grid">
                  {LANGUAGES.map((item) => (
                    <button key={item.code} onClick={() => chooseLanguage(item.code)} className={language === item.code ? 'selected' : ''}>
                      <strong>{item.native}</strong><small>{item.english}</small>
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <>
                <p>NOVA can listen while you play. Your microphone stays off until you grant permission. Audio is processed for the current turn and is not saved by this game.</p>
                <button className="gold-btn" onClick={() => void beginListening()}><Mic size={16} /> Enable voice &amp; begin</button>
                <button className="ghost-btn" onClick={() => { setStage('ready'); localStorage.setItem('reprealm.nova.onboarded.v1', '1'); setStatus('Voice is off. You can explore without a microphone.'); }}>Explore without microphone</button>
              </>
            )}
            <small className="nova-status">{status}</small>
          </div>
        </div>
      )}
      <div className={`nova-guardian-hud mood-${mood}`} aria-live="polite">
        <div className="nova-guardian-orb"><Sparkles size={17} /></div>
        <div className="nova-guardian-copy">
          <strong>NOVA</strong>
          <span>{mood === 'listening' ? 'Listening' : mood === 'thinking' ? 'Thinking' : mood === 'speaking' ? 'Speaking' : mood === 'offline' ? 'Voice offline' : 'Guardian companion'} · {language}</span>
          {subtitle && <small>{subtitle}</small>}
        </div>
        <span className="nova-connection">{sarvamAvailable ? 'SARVAM LIVE' : 'OFFLINE'}</span>
        <button aria-label={streamRef.current ? 'Mute microphone' : 'Enable microphone'} onClick={() => {
            if (streamRef.current) setMuted(true);
            else { setMuted(false); void beginListening(); }
          }}>
          {streamRef.current ? <MicOff size={16} /> : <Mic size={16} />}
        </button>
        <button aria-label="Stop NOVA speaking" onClick={stopAudio}><Volume2 size={16} /></button>
      </div>
    </>
  );
}
