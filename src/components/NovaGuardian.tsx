import { isSpeechPlaying, playSpeech } from '../game/speech.mjs';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Sparkles, Volume2 } from 'lucide-react';
import { getApiBase } from '../game/apiBase';
import { DAWN_ATOLL_MISSIONS } from '../game/data';
import { playerBus } from '../game/playerBus';
import { LanguageCode, useGameStore } from '../state/gameStore';
import { soundEngine } from '../game/audio';
import { matchVoiceCommand } from '../game/voiceCommands.mjs';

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
  const screen = useGameStore((s) => s.screen);
  const overlay = useGameStore((s) => s.overlay);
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
  const realtimeSocketRef = useRef<WebSocket | null>(null);
  const ttsSocketRef = useRef<WebSocket | null>(null);
  const realtimeActiveRef = useRef(false);
  const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const frameRef = useRef<number>(0);
  const speechStartedRef = useRef(false);
  const lastVoiceRef = useRef(0);
  const bargeStartedRef = useRef(0);
  const busyRef = useRef(false);
  const pendingTranscriptRef = useRef<string | null>(null);
  const handleTurnRef = useRef<((input: Blob | string) => Promise<void>) | null>(null);
  const requestProactiveRef = useRef<((prompt: string) => Promise<void>) | null>(null);
  const permissionAttemptedRef = useRef(false);
  const aliveRef = useRef(true);
  const sequenceRef = useRef(0);
  const apiBase = getApiBase();
  const stopRepSpeech = useRef(() => {});
  const repPlayback = useRef<{ audio: HTMLAudioElement | null; controller: AbortController } | null>(null);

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
    ttsSocketRef.current?.close();
    ttsSocketRef.current = null;
    soundEngine.setDucked(false);
    playerBus.novaMood = mutedRef.current ? 'idle' : 'listening';
    setMood(mutedRef.current ? 'idle' : 'listening');
  }, [muted]);

  const speak = useCallback(async (text: string) => {
    if (!text || mutedRef.current || ['intro', 'welcome'].includes(useGameStore.getState().overlay ?? '')) return;
    audioRef.current?.pause();
    ttsSocketRef.current?.close();
    const seq = ++sequenceRef.current;
    setSubtitle(text);
    setMood('speaking');
    playerBus.novaMood = 'speaking';
    soundEngine.setDucked(true);
    const finish = () => {
      if (seq !== sequenceRef.current) return;
      audioRef.current = null;
      soundEngine.setDucked(false);
      setMood(mutedRef.current ? 'idle' : 'listening');
      playerBus.novaMood = mutedRef.current ? 'idle' : 'listening';
    };
    try {
      if (typeof MediaSource !== 'undefined' && MediaSource.isTypeSupported('audio/mpeg')) {
        await new Promise<void>((resolve, reject) => {
          const socketUrl = new URL(`${apiBase}/guest/voice/tts-stream`, window.location.href);
          socketUrl.protocol = socketUrl.protocol === 'https:' ? 'wss:' : 'ws:';
          socketUrl.searchParams.set('language', language);
          const socket = new WebSocket(socketUrl.toString());
          ttsSocketRef.current = socket;
          const mediaSource = new MediaSource();
          const audio = new Audio();
          const objectUrl = URL.createObjectURL(mediaSource);
          audio.src = objectUrl;
          audioRef.current = audio;
          let sourceBuffer: SourceBuffer | null = null;
          let queue: Uint8Array[] = [];
          let final = false;
          let started = false;
          let settled = false;
          const settle = (error?: Error) => {
            if (settled) return;
            settled = true;
            if (error) reject(error); else resolve();
          };
          const appendNext = () => {
            if (!sourceBuffer || sourceBuffer.updating || !queue.length) {
              if (final && sourceBuffer && !sourceBuffer.updating && queue.length === 0 && mediaSource.readyState === 'open') {
                try { mediaSource.endOfStream(); } catch {}
              }
              return;
            }
            try { sourceBuffer.appendBuffer(queue.shift()!); }
            catch (error) { settle(error instanceof Error ? error : new Error('Audio stream buffer failed')); }
          };
          mediaSource.addEventListener('sourceopen', () => {
            try {
              sourceBuffer = mediaSource.addSourceBuffer('audio/mpeg');
              sourceBuffer.addEventListener('updateend', appendNext);
              socket.send(JSON.stringify({ type: 'text', data: { text } }));
              socket.send(JSON.stringify({ type: 'flush' }));
            } catch (error) { settle(error instanceof Error ? error : new Error('Audio stream unavailable')); }
          }, { once: true });
          socket.onmessage = (event) => {
            try {
              const message = JSON.parse(String(event.data));
              if (message.type === 'audio' && typeof message.data?.audio === 'string') {
                const binary = atob(message.data.audio);
                const bytes = new Uint8Array(binary.length);
                for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
                queue.push(bytes);
                appendNext();
                if (!started && seq === sequenceRef.current) {
                  started = true;
                  void playSpeech(audio).then(() => settle()).catch((error) => settle(error));
                }
              } else if (message.type === 'event' && message.data?.event_type === 'final') {
                final = true;
                appendNext();
                socket.close();
                if (!started) settle(new Error('Sarvam returned no audio chunks'));
              } else if (message.type === 'error' || message.type === 'proxy.error') {
                settle(new Error(message.data?.message || message.message || 'Sarvam streaming TTS failed'));
              }
            } catch { /* Ignore non-JSON frames. */ }
          };
          socket.onerror = () => settle(new Error('Streaming voice connection failed'));
          socket.onclose = () => {
            if (ttsSocketRef.current === socket) ttsSocketRef.current = null;
            if (!started && !settled) settle(new Error('Streaming voice closed before audio arrived'));
          };
          audio.onended = () => {
            if (seq === sequenceRef.current) finish();
            URL.revokeObjectURL(objectUrl);
          };
          audio.onerror = () => settle(new Error('The browser could not play streamed audio'));
          const timeout = window.setTimeout(() => settle(new Error('Streaming voice timed out')), 12000);
          const clear = () => window.clearTimeout(timeout);
          // Resolve/reject wrappers clear the bounded connection timeout.
          const originalResolve = resolve;
          const originalReject = reject;
          void originalResolve; void originalReject;
          mediaSource.addEventListener('sourceended', clear, { once: true });
        }).catch(async (error) => {
          if (error?.name === 'AbortError' || seq !== sequenceRef.current) return;
          audioRef.current?.pause();
          ttsSocketRef.current?.close();
          const data = await call('speak', { text, language });
          if (!aliveRef.current || seq !== sequenceRef.current) return;
          const fallback = new Audio(`data:audio/wav;base64,${data.audio}`);
          audioRef.current = fallback;
          fallback.onended = finish;
          await playSpeech(fallback);
        });
      } else {
        const data = await call('speak', { text, language });
        if (!aliveRef.current || seq !== sequenceRef.current) return;
        const audio = new Audio(`data:audio/wav;base64,${data.audio}`);
        audioRef.current = audio;
        audio.onended = finish;
        await playSpeech(audio);
      }
    } catch (error) {
      if (seq !== sequenceRef.current) return;
      soundEngine.setDucked(false);
      if (error instanceof DOMException && error.name === 'AbortError') { finish(); return; }
      setMood('offline');
      setStatus(error instanceof Error ? error.message : 'NOVA voice is unavailable.');
    }
  }, [apiBase, call, language]);

  useEffect(() => {
    if (overlay === 'intro' && (audioRef.current || ttsSocketRef.current)) stopAudio();
  }, [overlay, stopAudio]);

  useEffect(() => {
    const tally: Record<LanguageCode, (count: number, target: number) => string> = {
      'en-IN': (count, target) => count === target ? `${count}. Set complete.` : `${count}.`,
      'hi-IN': (count, target) => count === target ? `${count}। सेट पूरा हुआ।` : `${count}।`,
      'te-IN': (count, target) => count === target ? `${count}. సెట్ పూర్తి అయింది.` : `${count}.`,
      'kn-IN': (count, target) => count === target ? `${count}. ಸೆಟ್ ಪೂರ್ಣವಾಯಿತು.` : `${count}.`,
    };
    let pending: { count: number; target: number } | null = null;
    let closed = false;
    const next = async () => {
      if (closed || repPlayback.current || !pending) return;
      const { count, target } = pending;
      pending = null;
      const controller = new AbortController();
      const job = { audio: null as HTMLAudioElement | null, controller };
      repPlayback.current = job;
      let timeout = window.setTimeout(() => controller.abort(), 6500);
      try {
        const token = useGameStore.getState().token;
        const response = await fetch(`${apiBase}/${token ? 'voice' : 'guest/voice'}/speak`, {
          method: 'POST', signal: controller.signal,
          headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
          body: JSON.stringify({ text: tally[language](count, target), language }),
        });
        if (!response.ok) throw new Error('NOVA could not read the rep count.');
        const { audio: encoded } = await response.json();
        if (closed || controller.signal.aborted) return;
        if (typeof encoded !== 'string' || !encoded) throw new Error('NOVA returned no rep audio.');
        window.clearTimeout(timeout);
        const audio = new Audio(`data:audio/wav;base64,${encoded}`);
        job.audio = audio;
        await new Promise<void>((resolve, reject) => {
          const finish = () => resolve();
          const fail = () => reject(new Error('NOVA rep audio could not play.'));
          audio.addEventListener('ended', finish, { once: true });
          audio.addEventListener('error', fail, { once: true });
          audio.addEventListener('speechinterrupted', finish, { once: true });
          controller.signal.addEventListener('abort', finish, { once: true });
          timeout = window.setTimeout(fail, 8000);
          void playSpeech(audio, 1).catch(reject);
        });
      } catch (error) {
        if (!closed && !controller.signal.aborted && !(error instanceof DOMException && error.name === 'AbortError')) {
          setStatus('Rep audio unavailable. The on-screen count is still active.');
        }
      } finally {
        window.clearTimeout(timeout);
        job.audio?.pause();
        if (repPlayback.current === job) repPlayback.current = null;
        if (!closed) void next();
      }
    };
    const onRep = (event: Event) => {
      const { count, target } = (event as CustomEvent).detail ?? {};
      if (!Number.isInteger(count) || !Number.isInteger(target) || count < 1 || count > target) return;
      // Keep the spoken count current when several reps complete during synthesis.
      pending = { count, target };
      void next();
    };
    stopRepSpeech.current = () => {
      pending = null;
      repPlayback.current?.controller.abort();
      repPlayback.current?.audio?.pause();
    };
    window.addEventListener('reprealm:rep-counted', onRep);
    return () => {
      closed = true;
      window.removeEventListener('reprealm:rep-counted', onRep);
      stopRepSpeech.current();
      repPlayback.current = null;
    };
  }, [apiBase, language]);

  useEffect(() => {
    if (screen !== 'playing' || ['intro', 'welcome'].includes(overlay ?? '')) stopRepSpeech.current();
  }, [screen, overlay]);

  const handleTurn = useCallback(async (input: Blob | string) => {
    if (!aliveRef.current || mutedRef.current || (typeof input !== 'string' && input.size === 0)) return;
    if (busyRef.current) { if (typeof input === 'string') pendingTranscriptRef.current = input; return; }
    busyRef.current = true;
    setMood('thinking');
    playerBus.novaMood = 'thinking';
    const started = performance.now();
    try {
      let text = typeof input === 'string' ? input.trim() : '';
      if (typeof input !== 'string') {
        const form = new FormData();
        form.append('file', input, 'nova-turn.webm');
        form.append('language', language);
        const transcript = await call('listen', form, true);
        text = String(transcript.text || '').trim();
      }
      if (!text) return;
      setSubtitle(text);
      const state = useGameStore.getState();
      const command = matchVoiceCommand(text, language);
      if (command) {
        const replies: Record<LanguageCode, Record<string, string>> = {
          'en-IN': {
            ready: "You're ready. We'll begin gently. You can pause at any time.",
            wait: "Of course. Take your time. The waypoint will wait.",
            pause: "Adventure paused. Rest for as long as you need.",
            stop: "This session is stopped. Your completed progress is safe.",
            repeat: "I'll repeat the movement demonstration.",
            slow: "I'll slow the demonstration down.",
            easier: "Let's switch to an accessible, gentler option.",
            next: "I'll guide you to the current glowing objective.",
            break: "Take a break. We'll continue only when you're ready.",
            pain: "Let's stop the movement now. Rest, and ask someone nearby for help if you feel unwell or symptoms continue.",
          },
          'hi-IN': {
            ready: "ठीक है। हम धीरे-धीरे शुरू करेंगे। आप कभी भी विराम ले सकते हैं।",
            wait: "बिल्कुल। आराम से समय लें। रास्ता यहीं रहेगा।",
            pause: "आपका सफ़र रोक दिया गया है। जितना समय चाहिए आराम करें।",
            stop: "सत्र रोक दिया गया है। आपकी पूरी हुई प्रगति सुरक्षित है।",
            repeat: "मैं गतिविधि का प्रदर्शन फिर से दोहराऊँगी।",
            easier: "आइए, एक आसान और सुविधाजनक विकल्प चुनें।",
            next: "मैं आपको अगले चमकते उद्देश्य तक ले चलूँगी।",
            break: "आराम करें। तैयार होने पर ही आगे बढ़ेंगे।",
            pain: "अभी गतिविधि रोकते हैं। आराम करें और अस्वस्थ महसूस होने पर पास के किसी व्यक्ति से मदद लें।",
          },
          'te-IN': {
            ready: "సరే. మనం నెమ్మదిగా ప్రారంభిద్దాం. ఎప్పుడైనా విరామం తీసుకోవచ్చు.",
            wait: "పర్వాలేదు. మీకు సమయం తీసుకోండి. మార్గసూచిక వేచి ఉంటుంది.",
            pause: "ఆటను నిలిపివేశాం. మీకు కావలసినంత విశ్రాంతి తీసుకోండి.",
            stop: "ఈ సెషన్ ఆగింది. పూర్తయిన పురోగతి భద్రంగా ఉంది.",
            repeat: "కదలిక ప్రదర్శనను మళ్లీ చూపిస్తాను.",
            easier: "సులభమైన, అనుకూలమైన ఎంపికకు మారుదాం.",
            next: "ప్రస్తుత లక్ష్యానికి నేను మార్గనిర్దేశం చేస్తాను.",
            break: "విరామం తీసుకోండి. మీరు సిద్ధమైనప్పుడే కొనసాగిద్దాం.",
            pain: "ఇప్పుడే కదలికను ఆపుదాం. విశ్రాంతి తీసుకోండి; అస్వస్థత కొనసాగితే దగ్గరలోని వ్యక్తి సహాయం తీసుకోండి.",
          },
          'kn-IN': {
            ready: "ಸರಿ. ನಿಧಾನವಾಗಿ ಪ್ರಾರಂಭಿಸೋಣ. ಯಾವಾಗ ಬೇಕಾದರೂ ವಿರಾಮ ಪಡೆಯಬಹುದು.",
            wait: "ಖಂಡಿತ. ಸಮಯ ತೆಗೆದುಕೊಳ್ಳಿ. ಮಾರ್ಗಸೂಚಿ ಕಾಯುತ್ತದೆ.",
            pause: "ಆಟವನ್ನು ವಿರಾಮಗೊಳಿಸಲಾಗಿದೆ. ನಿಮಗೆ ಬೇಕಾದಷ್ಟು ವಿಶ್ರಾಂತಿ ಪಡೆಯಿರಿ.",
            stop: "ಈ ಅವಧಿ ನಿಲ್ಲಿಸಲಾಗಿದೆ. ಪೂರ್ಣಗೊಂಡ ಪ್ರಗತಿ ಸುರಕ್ಷಿತವಾಗಿದೆ.",
            repeat: "ಚಲನೆಯ ಪ್ರದರ್ಶನವನ್ನು ಮತ್ತೆ ತೋರಿಸುತ್ತೇನೆ.",
            easier: "ಸುಲಭವಾದ ಮತ್ತು ಅನುಕೂಲಕರ ಆಯ್ಕೆಗೆ ಬದಲಾಯಿಸೋಣ.",
            next: "ಪ್ರಸ್ತುತ ಗುರಿಯತ್ತ ನಾನು ಮಾರ್ಗದರ್ಶನ ನೀಡುತ್ತೇನೆ.",
            break: "ವಿರಾಮ ತೆಗೆದುಕೊಳ್ಳಿ. ನೀವು ಸಿದ್ಧರಾದಾಗ ಮಾತ್ರ ಮುಂದುವರಿಯೋಣ.",
            pain: "ಈಗ ಚಲನೆಯನ್ನು ನಿಲ್ಲಿಸೋಣ. ವಿಶ್ರಾಂತಿ ಪಡೆಯಿರಿ; ಅಸ್ವಸ್ಥತೆ ಮುಂದುವರಿದರೆ ಹತ್ತಿರದವರ ಸಹಾಯ ಪಡೆಯಿರಿ.",
          },
        };
        let reply = replies[language][command];
        if (command === 'ready') {
          if (state.missionPhase === 'introducing') state.beginMission();
          else reply = language === 'en-IN' ? 'Follow the glowing waypoint first. I will ask when the mission is ready.' : reply;
        } else if (command === 'wait') {
          if (state.missionPhase === 'introducing') state.deferMission(30);
          else if (state.overlay === 'workout') state.pauseMission();
        } else if (command === 'pause' || command === 'break' || command === 'pain') {
          if (state.overlay === 'workout' || state.missionPhase === 'introducing') state.pauseMission();
        } else if (command === 'stop') {
          state.executeNovaTool({ tool: 'stop_game' });
        } else if (command === 'repeat') {
          window.dispatchEvent(new CustomEvent('reprealm:repeat-demonstration'));
        } else if (command === 'slow') {
          window.dispatchEvent(new CustomEvent('reprealm:slow-demonstration'));
        } else if (command === 'easier') {
          const mission = DAWN_ATOLL_MISSIONS[(state.preview || state.world).step];
          if (mission) {
            try { localStorage.setItem(`reprealm.workout.v5.${mission.id}.alt`, '1'); } catch {}
          }
          state.setInputMode('keyboard');
          window.dispatchEvent(new CustomEvent('reprealm:easier-exercise'));
        } else if (command === 'next') {
          reply = state.executeNovaTool({ tool: 'get_current_objectives' });
        }
        state.pushNovaMessage({ role: 'player', text, language });
        state.pushNovaMessage({ role: 'nova', text: reply, language, live: true });
        setSubtitle(reply);
        await speak(reply);
        return;
      }
      const active = state.preview || state.world;
      const context = {
        player: { x: playerBus.x, y: playerBus.y, z: playerBus.z, yaw: playerBus.yaw },
        nearbyLandmark: playerBus.nearbyLabel,
        chapter: active.chapter,
        missionStep: active.step,
        missionPhase: state.missionPhase,
        objective: DAWN_ATOLL_MISSIONS[active.step]?.title || 'Dawn Atoll restored',
        currentMission: (() => {
          const mission = DAWN_ATOLL_MISSIONS[active.step];
          return mission ? {
            id: mission.id,
            title: mission.title,
            subtitle: mission.subtitle,
            activityId: mission.activityId,
            alternativeName: mission.alternativeName,
            targetValue: mission.targetValue,
            unitLabel: mission.unitLabel,
            instructions: mission.instructions,
            alternativeInstructions: mission.alternativeInstructions,
            safetyNote: mission.safetyNote,
            worldEffect: mission.worldEffect,
            energyType: mission.energyType,
          } : null;
        })(),
        worldPhase: active.phase,
        restorationPercent: state.kingdomRestoration,
        vitalis: state.vitalis,
        xp: state.xp,
        energy: state.energy,
        unlockedRegions: state.unlockedRegions,
        completedMissionIds: state.completedMissionIds,
        recentCompletedActivities: state.completedLog.slice(-4).map((entry) => ({
          missionId: entry.missionId,
          title: entry.title,
          method: entry.method,
          ts: entry.ts,
        })),
        cameraMode: state.inputMode,
        cameraTracking: state.inputMode === 'camera' ? 'camera mode selected; tracking status not inferred' : 'keyboard mode',
        language,
      };
      const decision = await call('command', {
        text, language, phase: active.phase, objective: String(context.objective),
        context,
        session_summary: state.novaMessages.slice(0, -12).slice(-8).map((message) =>
          `${message.role === 'player' ? 'Player' : 'NOVA'}: ${message.text.slice(0, 240)}`
        ).join('\n').slice(0, 1600) || null,
        history: state.novaMessages.slice(-12).map((message) => ({
          role: message.role === 'player' ? 'user' : 'assistant',
          content: message.text,
        })),
      });
      const actionReply = decision.tool ? state.executeNovaTool(decision) : '';
      const reply = typeof decision.reply === 'string' && decision.reply.trim()
        ? decision.reply.trim()
        : typeof actionReply === 'string' && actionReply.trim()
          ? actionReply.trim()
          : (language === 'hi-IN' ? 'मैंने आपकी बात सुनी, लेकिन जवाब तैयार नहीं हो पाया। क्या आप एक बार फिर कहेंगे?' : language === 'te-IN' ? 'మీ మాట విన్నాను, కానీ సమాధానం సిద్ధం కాలేదు. మరోసారి చెప్పగలరా?' : language === 'kn-IN' ? 'ನಿಮ್ಮ ಮಾತು ಕೇಳಿದೆ, ಆದರೆ ಉತ್ತರ ಸಿದ್ಧವಾಗಲಿಲ್ಲ. ಮತ್ತೊಮ್ಮೆ ಹೇಳುವಿರಾ?' : 'I heard you, but my response did not come through. Could you say that once more?');
      setSubtitle(reply);
      setStatus(`Voice turn · ${Math.round(performance.now() - started)} ms (speech recognition + reasoning; excludes audio playback)`);
      state.pushNovaMessage({ role: 'player', text, language });
      state.pushNovaMessage({ role: 'nova', text: reply, language, action: decision.tool, live: true });
      await speak(reply);
    } catch (error) {
      setMood('offline');
      playerBus.novaMood = 'idle';
      const fallback = language === 'hi-IN' ? 'माफ़ कीजिए, मेरा जवाब बीच में रुक गया। कृपया एक बार फिर कहें।' : language === 'te-IN' ? 'క్షమించండి, నా సమాధానం మధ్యలో ఆగిపోయింది. దయచేసి మరోసారి చెప్పండి.' : language === 'kn-IN' ? 'ಕ್ಷಮಿಸಿ, ನನ್ನ ಉತ್ತರ ಮಧ್ಯದಲ್ಲೇ ನಿಂತಿತು. ದಯವಿಟ್ಟು ಮತ್ತೊಮ್ಮೆ ಹೇಳಿ.' : 'Sorry, my reply was interrupted by a connection issue. Please say that again.';
      setStatus(error instanceof Error ? error.message : 'Voice turn failed. You can continue playing.');
      void speak(fallback);
    } finally {
      busyRef.current = false;
      const pending = pendingTranscriptRef.current;
      pendingTranscriptRef.current = null;
      if (pending && aliveRef.current && !mutedRef.current) void handleTurnRef.current?.(pending);
      if (aliveRef.current && !audioRef.current) {
        setMood(muted ? 'idle' : 'listening');
        playerBus.novaMood = muted ? 'idle' : 'listening';
      }
    }
  }, [call, language, muted, speak]);

  handleTurnRef.current = handleTurn;

  useEffect(() => {
    let lastText = '';
    let lastAt = 0;
    const translations: Record<string, Record<LanguageCode, string>> = {
      "Three, two, one. Begin when you're ready.": {
        'en-IN': "Three, two, one. Begin when you're ready.",
        'hi-IN': 'तीन, दो, एक। जब आप तैयार हों, शुरू करें।',
        'te-IN': 'మూడు, రెండు, ఒకటి. మీరు సిద్ధమైనప్పుడు ప్రారంభించండి.',
        'kn-IN': 'ಮೂರು, ಎರಡು, ಒಂದು. ನೀವು ಸಿದ್ಧರಾದಾಗ ಪ್ರಾರಂಭಿಸಿ.',
      },
      'Try moving a little more slowly.': {
        'en-IN': 'Try moving a little more slowly.',
        'hi-IN': 'थोड़ा और धीरे चलने की कोशिश करें।',
        'te-IN': 'కొంచెం నెమ్మదిగా కదలడానికి ప్రయత్నించండి.',
        'kn-IN': 'ಸ್ವಲ್ಪ ನಿಧಾನವಾಗಿ ಚಲಿಸಲು ಪ್ರಯತ್ನಿಸಿ.',
      },
      'Keep your torso steady and stay within a comfortable range.': {
        'en-IN': 'Keep your torso steady and stay within a comfortable range.',
        'hi-IN': 'धड़ को स्थिर रखें और आरामदायक सीमा में ही चलें।',
        'te-IN': 'మీ శరీర మధ్యభాగాన్ని స్థిరంగా ఉంచి సౌకర్యవంతమైన పరిధిలో కదలండి.',
        'kn-IN': 'ದೇಹದ ಮಧ್ಯಭಾಗವನ್ನು ಸ್ಥಿರವಾಗಿಟ್ಟು ಆರಾಮದಾಯಕ ವ್ಯಾಪ್ತಿಯಲ್ಲಿ ಚಲಿಸಿ.',
      },
      'Move through a comfortable, complete range before returning to start.': {
        'en-IN': 'Move through a comfortable, complete range before returning to start.',
        'hi-IN': 'शुरुआती स्थिति में लौटने से पहले आरामदायक पूरी गति करें।',
        'te-IN': 'ప్రారంభ స్థితికి తిరిగే ముందు సౌకర్యవంతమైన పూర్తి కదలిక చేయండి.',
        'kn-IN': 'ಆರಂಭಿಕ ಸ್ಥಿತಿಗೆ ಮರಳುವ ಮೊದಲು ಆರಾಮದಾಯಕ ಪೂರ್ಣ ಚಲನೆಯನ್ನು ಮಾಡಿ.',
      },
      'That repetition was completed. Well done.': {
        'en-IN': 'That repetition was completed. Well done.',
        'hi-IN': 'यह दोहराव पूरा हुआ। बहुत अच्छा।',
        'te-IN': 'ఈ పునరావృతం పూర్తయింది. బాగా చేశారు.',
        'kn-IN': 'ಈ ಪುನರಾವರ್ತನೆ ಪೂರ್ಣಗೊಂಡಿದೆ. ಚೆನ್ನಾಗಿದೆ.',
      },
      'I cannot see the joints needed for this movement. Reposition the camera.': {
        'en-IN': "I can't see the joints needed for this movement. Reposition the camera.",
        'hi-IN': 'इस गतिविधि के लिए ज़रूरी जोड़ दिखाई नहीं दे रहे। कैमरे की स्थिति बदलें।',
        'te-IN': 'ఈ కదలికకు అవసరమైన కీళ్లు కనిపించడం లేదు. కెమెరా స్థానాన్ని మార్చండి.',
        'kn-IN': 'ಈ ಚಲನೆಗೆ ಬೇಕಾದ ಕೀಲುಗಳು ಕಾಣುತ್ತಿಲ್ಲ. ಕ್ಯಾಮೆರಾದ ಸ್ಥಾನವನ್ನು ಬದಲಿಸಿ.',
      },
      'Hold still briefly while tracking recovers.': {
        'en-IN': 'Hold still briefly while tracking recovers.',
        'hi-IN': 'ट्रैकिंग ठीक होने तक थोड़ी देर स्थिर रहें।',
        'te-IN': 'ట్రాకింగ్ తిరిగి స్థిరపడే వరకు కొద్దిసేపు కదలకుండా ఉండండి.',
        'kn-IN': 'ಟ್ರ್ಯಾಕಿಂಗ್ ಮರಳಿ ಸ್ಥಿರವಾಗುವವರೆಗೆ ಸ್ವಲ್ಪ ಹೊತ್ತು ಸ್ಥಿರವಾಗಿರಿ.',
      },
    };
    const onFeedback = (event: Event) => {
      const text = (event as CustomEvent).detail?.text;
      if (typeof text !== 'string' || !text || text.startsWith('Calibrating') || repPlayback.current) return;
      const now = Date.now();
      if (text === lastText && now - lastAt < 5000) return;
      if (now - lastAt < 2800) return;
      lastText = text;
      lastAt = now;
      const spoken = translations[text]?.[language] || text;
      stopAudio();
      void speak(spoken);
    };
    window.addEventListener('reprealm:motion-feedback', onFeedback);
    return () => window.removeEventListener('reprealm:motion-feedback', onFeedback);
  }, [language, speak, stopAudio]);

  useEffect(() => {
    const onArrival = () => { void requestProactiveRef.current?.('A quest waypoint has just been reached. Welcome the player to this mission, explain the purpose of the objective in a fresh natural sentence, describe the exercise and the character demonstration, then ask whether they are ready. Do not begin the physical activity until the player confirms readiness.'); };
    window.addEventListener('reprealm:mission-arrival', onArrival);
    return () => window.removeEventListener('reprealm:mission-arrival', onArrival);
  }, [language]);

  const requestProactive = useCallback(async (prompt: string) => {
    if (sarvamAvailable === false || mutedRef.current || busyRef.current) return;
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
      const mission = DAWN_ATOLL_MISSIONS[active.step];
      const result = await call('command', {
        text: prompt,
        language,
        phase: active.phase,
        objective: String(context.objective),
        context: {
          ...context,
          currentMission: mission ? {
            id: mission.id, title: mission.title, subtitle: mission.subtitle,
            activityId: mission.activityId, instructions: mission.instructions,
            targetValue: mission.targetValue, unitLabel: mission.unitLabel,
            worldEffect: mission.worldEffect, energyType: mission.energyType,
          } : null,
        },
        session_summary: state.novaMessages.slice(-8).map((message) =>
          `${message.role === 'player' ? 'Player' : message.role === 'nova' ? 'NOVA' : 'Context'}: ${message.text.slice(0, 220)}`
        ).join('\n').slice(0, 1400) || null,
        history: state.novaMessages.slice(-10).filter((message) => message.role !== 'system').map((message) => ({
          role: message.role === 'player' ? 'user' : 'assistant',
          content: message.text,
        })),
      });
      const actionReply = result.tool ? state.executeNovaTool(result) : '';
      const reply = typeof result.reply === 'string' && result.reply.trim()
        ? result.reply.trim()
        : typeof actionReply === 'string' && actionReply.trim()
          ? actionReply.trim()
          : '';
      if (reply && aliveRef.current) {
        state.pushNovaMessage({ role: 'system', text: prompt, language });
        state.pushNovaMessage({ role: 'nova', text: reply, language, action: result.tool, live: true });
        setSubtitle(reply);
        await speak(reply);
      }
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'NOVA could not prepare guidance.');
      const fallback = language === 'hi-IN' ? 'मिशन की जानकारी अभी नहीं मिल रही। आप चमकते हुए लक्ष्य की ओर बढ़ते रहें।' : language === 'te-IN' ? 'మిషన్ వివరాలు ఇప్పుడే అందడం లేదు. మెరుస్తున్న లక్ష్యం వైపు కొనసాగండి.' : language === 'kn-IN' ? 'ಮಿಷನ್ ವಿವರಗಳು ಈಗ ಲಭ್ಯವಿಲ್ಲ. ಹೊಳೆಯುವ ಗುರಿಯತ್ತ ಮುಂದುವರಿಯಿರಿ.' : 'I could not reach the mission guide just now. Keep following the glowing objective; I am still here.';
      await speak(fallback);
    } finally {
      busyRef.current = false;
    }
  }, [call, language, sarvamAvailable, speak]);

  requestProactiveRef.current = requestProactive;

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
    permissionAttemptedRef.current = true;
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
      const socketUrl = new URL(`${apiBase}/guest/voice/realtime`, window.location.href);
      socketUrl.protocol = socketUrl.protocol === 'https:' ? 'wss:' : 'ws:';
      socketUrl.searchParams.set('language', 'auto');
      const realtime = new WebSocket(socketUrl.toString());
      realtime.binaryType = 'arraybuffer';
      realtimeSocketRef.current = realtime;
      realtime.onopen = () => { realtimeActiveRef.current = true; setStatus('NOVA realtime voice connected · Saaras live transcription'); };
      realtime.onmessage = (event) => {
        if (typeof event.data !== 'string') return;
        try {
          const message = JSON.parse(event.data);
          if (message.event === 'vad.speech_start') {
            if (audioRef.current) stopAudio();
            setMood('listening');
          } else if (message.event === 'transcript.partial' && typeof message.text === 'string') {
            setSubtitle(message.text);
          } else if (message.event === 'transcript.final' && typeof message.text === 'string' && message.text.trim()) {
            setSubtitle(message.text.trim());
            void handleTurn(message.text.trim());
          } else if (message.event === 'error' && message.is_fatal) {
            setStatus('Realtime voice needs to reconnect. You can keep exploring.');
            realtimeActiveRef.current = false;
          } else if (message.event === 'proxy.error') {
            setStatus(message.message || 'Realtime voice disconnected.');
            realtimeActiveRef.current = false;
          }
        } catch { /* Ignore malformed provider events. */ }
      };
      realtime.onclose = () => { realtimeActiveRef.current = false; };
      const processor = context.createScriptProcessor(4096, 1, 1);
      scriptProcessorRef.current = processor;
      processor.onaudioprocess = (event) => {
        if (realtime.readyState !== WebSocket.OPEN) return;
        const inputSamples = event.inputBuffer.getChannelData(0);
        const ratio = context.sampleRate / 16000;
        const outputLength = Math.floor(inputSamples.length / ratio);
        const pcm = new Int16Array(outputLength);
        for (let i = 0; i < outputLength; i += 1) {
          const sample = inputSamples[Math.min(inputSamples.length - 1, Math.floor(i * ratio))];
          pcm[i] = Math.max(-1, Math.min(1, sample)) < 0
            ? Math.max(-32768, Math.round(sample * 32768))
            : Math.min(32767, Math.round(sample * 32767));
        }
        realtime.send(pcm.buffer);
      };
      source.connect(processor);
      processor.connect(context.destination);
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
        if (!realtimeActiveRef.current && !isSpeechPlaying() && !busyRef.current && rms > 0.035) {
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
        if (!realtimeActiveRef.current && speechStartedRef.current && now - lastVoiceRef.current > 1050) {
          speechStartedRef.current = false;
          if (recorderRef.current?.state === 'recording') recorderRef.current.stop();
        }
        frameRef.current = requestAnimationFrame(tick);
      };
      frameRef.current = requestAnimationFrame(tick);
    } catch {
      try { localStorage.setItem('reprealm.nova.mic-denied.v1', '1'); } catch {}
      setStatus('Microphone permission was not granted. Voice is off; you can still explore and use the visible controls.');
      setStage('ready');
      localStorage.setItem('reprealm.nova.onboarded.v1', '1');
      setMood('offline');
    }
  }, [apiBase, handleTurn, language, muted, speak, stopAudio]);

  useEffect(() => {
    aliveRef.current = true;
    fetch(`${apiBase}/health`).then((r) => r.json()).then((data) => {
      setSarvamAvailable(Boolean(data.sarvam_configured));
      if (!data.sarvam_configured) setStatus('Sarvam is not configured on this server. Voice is unavailable; gameplay remains available.');
    }).catch(() => { setSarvamAvailable(false); setStatus('Cannot reach the Sarvam service. Gameplay remains available.'); });
    const saved = localStorage.getItem('reprealm.language.v1') as LanguageCode | null;
    if (saved && LANGUAGES.some((item) => item.code === saved)) setLanguage(saved);
    return () => {
      aliveRef.current = false;
      cancelAnimationFrame(frameRef.current);
      if (recorderRef.current?.state === 'recording') recorderRef.current.stop();
      realtimeSocketRef.current?.close();
      realtimeSocketRef.current = null;
      realtimeActiveRef.current = false;
      scriptProcessorRef.current?.disconnect();
      scriptProcessorRef.current = null;
      streamRef.current?.getTracks().forEach((track) => track.stop());
      void audioContextRef.current?.close();
      audioRef.current?.pause();
      soundEngine.setDucked(false);
      playerBus.novaMood = 'idle';
    };
  }, [apiBase, setLanguage, setSarvamAvailable]);

  useEffect(() => {
    if (screen === 'playing' && stage === 'language' && localStorage.getItem('reprealm.language.v1')) {
      setStage('ready');
    }
  }, [screen, stage]);

  useEffect(() => {
    if (screen === 'playing' && overlay !== 'intro' && stage === 'ready' && !muted && !streamRef.current && !permissionAttemptedRef.current && localStorage.getItem('reprealm.nova.mic-denied.v1') !== '1') {
      void beginListening();
    }
  }, [screen, overlay, stage, muted, beginListening]);

  useEffect(() => {
    if (muted) {
      cancelAnimationFrame(frameRef.current);
      if (recorderRef.current?.state === 'recording') recorderRef.current.stop();
      realtimeSocketRef.current?.close();
      realtimeSocketRef.current = null;
      realtimeActiveRef.current = false;
      scriptProcessorRef.current?.disconnect();
      scriptProcessorRef.current = null;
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
    setStage('ready');
  };

  return (
    <>
      {stage !== 'ready' && screen === 'playing' && !localStorage.getItem('reprealm.language.v1') && (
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
      <div hidden={screen !== 'playing' || overlay === 'intro'} className={`nova-guardian-hud mood-${mood}`} aria-live="polite">
        <div className="nova-guardian-orb"><Sparkles size={17} /></div>
        <div className="nova-guardian-copy">
          <strong>NOVA</strong>
          <span>{mood === 'listening' ? 'Listening' : mood === 'thinking' ? 'Thinking' : mood === 'speaking' ? 'Speaking' : mood === 'offline' ? 'Voice offline' : 'Guardian companion'} · {language}</span>
          {subtitle && <small>{subtitle}</small>}
        </div>
        <span className="nova-connection">{sarvamAvailable ? 'SARVAM READY' : 'OFFLINE'}</span>
        <button aria-label={streamRef.current ? 'Mute microphone' : 'Enable microphone'} onClick={() => {
            if (streamRef.current) setMuted(true);
            else { setMuted(false); void beginListening(); }
          }}>
          {streamRef.current ? <MicOff size={16} /> : <Mic size={16} />}
        </button>
        <button aria-label="Stop NOVA speaking" onClick={() => { stopAudio(); stopRepSpeech.current(); }}><Volume2 size={16} /></button>
      </div>
    </>
  );
}
