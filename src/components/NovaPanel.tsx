import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Send, Sparkles, Square, Volume2, X } from 'lucide-react';
import { soundEngine } from '../game/audio';
import { getApiBase } from '../game/apiBase';
import { enqueueSpeech, isNovaSpeaking, registerSpeech, bargeIn, getCurrentSpeech, type SpeechPriority } from '../game/speechScheduler';
import { DAWN_ATOLL_MISSIONS } from '../game/data';
import { playerBus } from '../game/playerBus';
import { LanguageCode, useGameStore } from '../state/gameStore';

const LANGUAGES: Array<{ code: LanguageCode; label: string }> = [
  { code: 'en-IN', label: 'English (IN)' },
  { code: 'hi-IN', label: 'हिन्दी (Hindi)' },
  { code: 'te-IN', label: 'తెలుగు (Telugu)' },
  { code: 'kn-IN', label: 'ಕನ್ನಡ (Kannada)' },
];

const QUICK_PROMPTS = [
  'What is my current quest?',
  'Start my workout',
  'I am getting tired',
  'My knee hurts',
  'Give me an easier alternative',
  'Explain this realm',
  'Can we continue in Telugu?',
  'What have I achieved today?',
  "What's today's daily restoration?",
  'Open the map',
  'Open my inventory',
];

function routeLocalFallback(text: string): { tool: string; value?: string | null } {
  const q = text.toLowerCase();
  if (q.includes('pause')) return { tool: 'pause_game' };
  if (q.includes('resume')) return { tool: 'resume_game' };
  if (q.includes('stop')) return { tool: 'stop_game' };
  if (q.includes('start') || q.includes('workout') || q.includes('exercise')) return { tool: 'start_mission' };
  if (q.includes('alternative') || q.includes('easier') || q.includes('seated')) return { tool: 'request_activity_alternative' };
  if (q.includes('map') || q.includes('atlas')) return { tool: 'open_map' };
  if (q.includes('inventory') || q.includes('relic') || q.includes('bag')) return { tool: 'open_inventory' };
  if (q.includes('research') || q.includes('library') || q.includes('source')) return { tool: 'show_research_evidence' };
  if (q.includes('explain') || q.includes('realm') || q.includes('story')) return { tool: 'explain_realm' };
  if (q.includes('progress') || q.includes('level')) return { tool: 'get_campaign_progress' };
  if (q.includes('hint') || q.includes('where')) return { tool: 'request_hint' };
  if (q.includes('hindi')) return { tool: 'change_language', value: 'hi-IN' };
  if (q.includes('telugu')) return { tool: 'change_language', value: 'te-IN' };
  if (q.includes('kannada')) return { tool: 'change_language', value: 'kn-IN' };
  if (q.includes('english')) return { tool: 'change_language', value: 'en-IN' };
  if (q.includes('save')) return { tool: 'save_progress' };
  if (q.includes('daily') || q.includes('restoration') || q.includes('today')) return { tool: 'show_daily_restoration' };
  return { tool: 'get_current_objectives' };
}

export default function NovaPanel() {
  const {
    language,
    token,
    world,
    preview,
    novaMessages,
    sarvamAvailable,
    setLanguage,
    setOverlay,
    pushNovaMessage,
    executeNovaTool,
    setSarvamAvailable,
    xp,
    kingdom_restoration,
    completedLog,
  } = useGameStore();

  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [recording, setRecording] = useState(false);
  const [status, setStatus] = useState('');
  const [speaking, setSpeaking] = useState(false);
  const [missionStartTs, setMissionStartTs] = useState<number | null>(null);
  const [fatigueReported, setFatigueReported] = useState(false);
  const [discomfortReported, setDiscomfortReported] = useState(false);
  const [trackingConfidence, setTrackingConfidence] = useState<string | null>(null);

  const recRef = useRef<MediaRecorder | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const speechSeq = useRef(0);

  const activeWorld = preview || world;
  const objective = DAWN_ATOLL_MISSIONS[activeWorld.step]?.title || 'Dawn Atoll restored';
  const apiBase = getApiBase();
  const completedExercises = (completedLog || []).map((r) => r.missionId);
  const previousActions = (novaMessages || [])
    .filter((m) => m.action)
    .map((m) => m.action!)
    .slice(-10);
  const sessionDate = new Date().toISOString().slice(0, 10);

  function buildDirectorContext() {
    return {
      chapter: activeWorld.chapter,
      step: activeWorld.step,
      phase: activeWorld.phase,
      language,
      input_mode: inputMode,
      xp,
      kingdom_restoration,
      mission_duration_sec: missionStartTs ? Math.max(0, Math.floor((Date.now() - missionStartTs) / 1000)) : null,
      fatigue_reported: fatigueReported,
      discomfort_reported: discomfortReported,
      tracking_confidence: trackingConfidence,
      previous_actions: previousActions,
      completed_exercises: completedExercises,
      session_date: sessionDate,
    };
  }

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [novaMessages]);

  useEffect(() => {
    // Check live Sarvam server status honestly
    fetch(`${apiBase}/health`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && typeof d.sarvam_configured === 'boolean') setSarvamAvailable(d.sarvam_configured);
      })
      .catch(() => setSarvamAvailable(false));
    return () => {
      if (recRef.current?.state === 'recording') recRef.current.stop();
      audioRef.current?.pause();
      soundEngine.setDucked(false);
      playerBus.novaMood = 'idle';
    };
  }, [apiBase, setSarvamAvailable]);

  // Register the unified speech scheduler so NOVA never overlaps herself and
  // higher-priority speech (safety, mission) can interrupt lower-priority
  // narration. While NOVA speaks, transcription is suppressed to avoid
  // NOVA transcribing her own audio (feedback loop).
  useEffect(() => {
    registerSpeech(
      async (req) => {
        setSpeaking(true);
        playerBus.novaMood = 'speaking';
        soundEngine.setDucked(true);
        try {
          const data = await callSarvam('speak', { text: req.text, language: req.language });
          const el = new Audio(`data:audio/wav;base64,${data.audio}`);
          el.onended = () => {
            setSpeaking(false);
            playerBus.novaMood = 'idle';
            soundEngine.setDucked(false);
          };
          el.onerror = () => {
            setSpeaking(false);
            playerBus.novaMood = 'idle';
            soundEngine.setDucked(false);
          };
          await el.play();
          return el;
        } catch (err) {
          setStatus(err instanceof Error ? err.message : 'Voice playback failed.');
          setSpeaking(false);
          playerBus.novaMood = 'idle';
          soundEngine.setDucked(false);
          throw err;
        }
      },
      () => {
        setSpeaking(false);
        playerBus.novaMood = 'idle';
        soundEngine.setDucked(false);
      },
    );
  }, [callSarvam, language]);

  async function callSarvam(path: string, body: unknown, isForm = false) {
    const endpoint = token ? `${apiBase}/voice/${path}` : `${apiBase}/guest/voice/${path}`;
    const headers: Record<string, string> = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    if (!isForm) headers['Content-Type'] = 'application/json';
    const res = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: isForm ? (body as FormData) : JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(typeof data.detail === 'string' ? data.detail : `Service returned ${res.status}`);
    }
    return data;
  }

  async function handleSend(rawText?: string) {
    const text = (rawText ?? input).trim();
    if (!text) return;
    setInput('');
    pushNovaMessage({ role: 'player', text, language });
    setBusy(true);
    setStatus('Thinking…');
    playerBus.novaMood = 'thinking';

    // Player-reported state feeds the Director's safety constraints.
    const lower = text.toLowerCase();
    if (lower.includes('tired') || lower.includes('fatigue') || lower.includes('exhausted')) {
      setFatigueReported(true);
    }
    if (lower.includes('pain') || lower.includes('hurt') || lower.includes('sore') || lower.includes('discomfort')) {
      setDiscomfortReported(true);
    }

    try {
      // Try live Sarvam 105B Adaptive Game Director first when configured
      if (sarvamAvailable) {
        const decision = await callSarvam('direct', {
          context: buildDirectorContext(),
          utterance: text,
          language,
        });
        const d = decision.decision as {
          tool: string;
          value?: string | null;
          reasoning?: string;
          confirm_required?: boolean;
        };
        const reply = executeNovaTool({ tool: d.tool, value: d.value });
        pushNovaMessage({ role: 'nova', text: reply, language, action: d.tool, live: true });
        setStatus(
          `Executed via Adaptive Director (${d.tool}) · ${d.reasoning ? d.reasoning : ''}`
        );
        // Speak the director's reply with conversation priority so the player
        // hears NOVA's adaptation immediately.
        void handleSpeak(reply, 2);
      } else {
        // Transparent local command router (never claims to be a live Sarvam call)
        const decision = routeLocalFallback(text);
        const reply = executeNovaTool(decision);
        pushNovaMessage({ role: 'nova', text: reply, language, action: decision.tool, live: false });
        setStatus('Live Sarvam API is not configured on this server — used local game-command router.');
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      setStatus(`Live Sarvam error: ${msg}`);
      const fallback = routeLocalFallback(text);
      const reply = executeNovaTool(fallback);
      pushNovaMessage({ role: 'nova', text: reply, language, action: fallback.tool, live: false });
    } finally {
      setBusy(false);
      playerBus.novaMood = 'idle';
    }
  }

  async function handleRecord() {
    if (recRef.current?.state === 'recording') {
      recRef.current.stop();
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus('Microphone API unavailable on this browser.');
      return;
    }
    setStatus('Requesting microphone…');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      recRef.current = recorder;
      const chunks: Blob[] = [];
      recorder.ondataavailable = (e) => chunks.push(e.data);
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        setRecording(false);
        playerBus.novaMood = 'thinking';
        if (!sarvamAvailable) {
          setStatus('Audio recorded, but live Sarvam Saaras STT is not configured on this server. Type your command below.');
          playerBus.novaMood = 'idle';
          return;
        }
        setBusy(true);
        setStatus('Transcribing via Sarvam Saaras…');
        try {
          const type = (recorder.mimeType || 'audio/webm').split(';')[0];
          const form = new FormData();
          form.append('file', new Blob(chunks, { type }), `command.${type.split('/')[1] || 'webm'}`);
          form.append('language', language);
          const result = await callSarvam('listen', form, true);
          setInput(result.text || '');
          setStatus('Transcript ready — review and press Send.');
        } catch (err) {
          setStatus(err instanceof Error ? err.message : 'Transcription failed.');
        } finally {
          setBusy(false);
          playerBus.novaMood = 'idle';
        }
      };
      recorder.start();
      setRecording(true);
      playerBus.novaMood = 'listening';
      setStatus('Listening… tap again to finish (max 10s).');
      window.setTimeout(() => {
        if (recorder.state === 'recording') recorder.stop();
      }, 10000);
    } catch {
      setStatus('Microphone permission denied. Text commands remain available.');
      playerBus.novaMood = 'idle';
    }
  }

  async function handleSpeak(text: string, priority: SpeechPriority = 6) {
    if (!sarvamAvailable) {
      setStatus('Live Sarvam Bulbul TTS is not configured on this server.');
      return;
    }
    // While NOVA is speaking, suppress new lower/equal-priority utterances to
    // prevent overlap and NOVA transcribing her own audio.
    if (isNovaSpeaking() && priority <= (getCurrentSpeech?.()?.priority ?? 0)) return;
    enqueueSpeech({
      id: `nova-speak-${++speechSeq.current}`,
      text,
      language,
      priority,
    });
  }

  const lastNova = [...novaMessages].reverse().find((m) => m.role === 'nova');

  return (
    <div className="overlay-backdrop" role="dialog" aria-modal="true" aria-label="NOVA Companion">
      <div className="glass-modal nova-modal">
        <div className="modal-header">
          <div className="nova-head">
            <div className={`nova-badge-orb ${recording ? 'is-listening' : speaking ? 'is-speaking' : ''}`}>
              <Sparkles size={18} />
            </div>
            <div>
              <span className="modal-eyebrow">
                {sarvamAvailable ? 'LIVE SARVAM AI CONNECTED' : 'LOCAL COMMAND ROUTER · SARVAM KEY NOT SET'}
              </span>
              <h2>NOVA Companion</h2>
            </div>
          </div>
          <button className="icon-close" onClick={() => setOverlay(null)} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {/* Language & Status bar */}
        <div className="nova-toolbar">
          <select
            aria-label="Language"
            value={language}
            onChange={(e) => setLanguage(e.target.value as LanguageCode)}
            className="glass-select"
          >
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>{l.label}</option>
            ))}
          </select>
          <button
            className="ghost-btn"
            disabled={!lastNova || speaking}
            onClick={() => lastNova && handleSpeak(lastNova.text)}
          >
            <Volume2 size={14} /> {speaking ? 'Speaking…' : 'Speak Reply'}
          </button>
          <button
            className="ghost-btn"
            onClick={() => {
              bargeIn();
              audioRef.current?.pause();
              soundEngine.setDucked(false);
              setSpeaking(false);
            }}
          >
            <Square size={12} /> Silence
          </button>
        </div>

        {/* Conversation Feed */}
        <div ref={scrollRef} className="nova-feed">
          {novaMessages.map((m) => (
            <div key={m.id} className={`nova-msg is-${m.role}`}>
              <p>{m.text}</p>
              {m.action && (
                <small>
                  action: <code>{m.action}</code> · {m.live ? 'Sarvam 105B' : 'local router'}
                </small>
              )}
            </div>
          ))}
        </div>

        {/* Quick Command Chips */}
        <div className="quick-chips">
          {QUICK_PROMPTS.map((q) => (
            <button key={q} className="chip-btn" onClick={() => handleSend(q)} disabled={busy || recording}>
              {q}
            </button>
          ))}
        </div>

        {/* Input Bar with Push-to-Talk */}
        <div className="nova-input-row">
          <button
            className={`ptt-btn ${recording ? 'is-recording' : ''}`}
            onClick={handleRecord}
            disabled={busy}
            aria-label={recording ? 'Stop recording' : 'Push to talk'}
            title={recording ? 'Stop recording' : 'Record voice command'}
          >
            {recording ? <MicOff size={18} /> : <Mic size={18} />}
          </button>
          <input
            type="text"
            className="nova-text-input"
            placeholder="Ask NOVA about quests, workouts, realms, or languages…"
            value={input}
            maxLength={400}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !busy && handleSend()}
          />
          <button className="gold-btn" onClick={() => handleSend()} disabled={busy || !input.trim()}>
            <Send size={15} /> Send
          </button>
        </div>

        {status && <p className="nova-status-line" role="status">{status}</p>}
      </div>
    </div>
  );
}
