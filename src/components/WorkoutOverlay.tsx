import React, { useEffect, useRef, useState } from 'react';
import {
  Accessibility,
  AlertTriangle,
  Camera as CameraIcon,
  CheckCircle2,
  Pause,
  Play,
  RotateCcw,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import Camera from '../Camera';
import { soundEngine } from '../game/audio';
import { getApiBase } from '../game/apiBase';
import {
  DAWN_ATOLL_MISSIONS,
  ENERGY_META,
  VerificationMethod,
  getSourceById,
} from '../game/data';
import { useGameStore } from '../state/gameStore';

export default function WorkoutOverlay() {
  const {
    activeMissionStep,
    preview,
    world,
    profile,
    language,
    token,
    inputMode,
    setOverlay,
    setInputMode,
    completeMissionWorkout,
    sarvamAvailable,
  } = useGameStore();

  const step = activeMissionStep ?? (preview || world).step;
  const mission = DAWN_ATOLL_MISSIONS[Math.min(step, DAWN_ATOLL_MISSIONS.length - 1)];
  const meta = ENERGY_META[mission.energyType];

  // Fitness-profile adaptation: default to the gentle alternative when the
  // explorer prefers a seated position, keeping volume appropriate.
  const [useAlt, setUseAlt] = useState(profile?.position === 'Seated');
  const [running, setRunning] = useState(false);
  const [resting, setResting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [restLeft, setRestLeft] = useState(0);
  const [method, setMethod] = useState<VerificationMethod>(
    preview ? 'demo' : mission.mode === 'timer' ? 'timer' : 'manual',
  );
  const [cameraReps, setCameraReps] = useState(0);
  const [speaking, setSpeaking] = useState(false);
  const [voiceNote, setVoiceNote] = useState('');

  // Timer / rest ticker
  useEffect(() => {
    if (resting) {
      const id = window.setInterval(() => {
        setRestLeft((r) => {
          if (r <= 1) {
            setResting(false);
            return 0;
          }
          return r - 1;
        });
      }, 1000);
      return () => clearInterval(id);
    }
    if (running && mission.mode === 'timer') {
      const id = window.setInterval(() => {
        setProgress((p) => {
          const next = Math.min(mission.targetValue, p + 1);
          if (next === mission.targetValue) setRunning(false);
          return next;
        });
      }, 1000);
      return () => clearInterval(id);
    }
  }, [running, resting, mission.mode, mission.targetValue]);

  const seatedExtension = useAlt && mission.anim === 'squat';
  const pct = Math.min(100, Math.round((progress / mission.targetValue) * 100));
  const done = progress >= mission.targetValue;

  const addRep = (camera = false) => {
    if (resting || done || mission.mode !== 'reps') return;
    if (camera) setCameraReps(count => Math.min(mission.targetValue, count + 1));
    soundEngine.playRepTick();
    setProgress((p) => Math.min(mission.targetValue, p + 1));
  };

  const handleFinish = () => {
    completeMissionWorkout({
      missionId: mission.id,
      method: preview
        ? 'Demonstration mode'
        : cameraReps === mission.targetValue && done
          ? seatedExtension ? 'Local seated knee extension' : 'Local camera pointer'
          : mission.mode === 'timer'
            ? 'Timer-based activity'
            : 'Manually confirmed activity',
      alternativeUsed: useAlt,
    });
  };

  const narration = useRef<AbortController | null>(null);
  const playback = useRef<HTMLAudioElement | null>(null);

  const releaseNarration = () => {
    narration.current?.abort();
    narration.current = null;
    playback.current?.pause();
    playback.current = null;
    soundEngine.setDucked(false);
  };
  useEffect(() => releaseNarration, []);
  const speakInstructions = async () => {
    if (speaking) {
      releaseNarration();
      setSpeaking(false);
      return;
    }
    if (!sarvamAvailable && !token) {
      setVoiceNote('Live Sarvam voice is not configured on this server. Follow the written instructions below.');
      return;
    }
    const request = new AbortController();
    narration.current = request;
    setSpeaking(true);
    setVoiceNote('');
    soundEngine.setDucked(true);
    try {
      const apiBase = getApiBase();
      const endpoint = token ? `${apiBase}/voice/speak` : `${apiBase}/guest/voice/speak`;
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;
      const text = `${mission.title}. ${(useAlt ? mission.alternativeInstructions : mission.instructions).join(' ')}`;
      const res = await fetch(endpoint, {
        method: 'POST',
        signal: request.signal,
        headers,
        body: JSON.stringify({ text, language }),
      });
      if (!res.ok) throw new Error('Live Sarvam narration unavailable.');
      const data = await res.json();
      const audio = new Audio(`data:audio/wav;base64,${data.audio}`);
      if (request.signal.aborted) return;
      playback.current = audio;
      const finish = () => {
        if (narration.current !== request) return;
        releaseNarration();
        setSpeaking(false);
      };
      audio.onended = finish;
      audio.onerror = () => {
        if (request.signal.aborted) return;
        setVoiceNote('Narration playback failed. The written instructions are available below.');
        finish();
      };
      await audio.play();
    } catch {
      if (request.signal.aborted) return;
      setVoiceNote('Live Sarvam narration could not be reached. Written instructions remain active.');
      releaseNarration();
      setSpeaking(false);
    }
  };

  const activeInstructions = useAlt ? mission.alternativeInstructions : mission.instructions;
  const verificationBadge =
    preview
      ? 'Demo preview mode'
      : inputMode === 'camera' && mission.mode === 'reps'
        ? 'Local pose pointer (not clinical tracking)'
        : method === 'timer'
          ? 'Timer-based self-paced'
          : 'Manually confirmed';

  return (
    <div className="overlay-backdrop" role="dialog" aria-modal="true" aria-label={mission.title}>
      <div className="glass-modal workout-modal">
        <div className="modal-header">
          <div>
            <span className="modal-eyebrow" style={{ color: meta.color }}>
              {meta.label} · +{mission.energyReward} Energy · +{mission.xpReward} XP
            </span>
            <h2>{mission.title}</h2>
            <p className="modal-subtitle">{mission.subtitle}</p>
          </div>
          <button className="icon-close" onClick={() => setOverlay(null)} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {/* Honest Verification Badge + Accessible Alternative Toggle */}
        <div className="workout-meta-bar">
          <span className="verify-badge">{verificationBadge}</span>
          <button
            className={`alt-toggle ${useAlt ? 'is-on' : ''}`}
            onClick={() => { setUseAlt((v) => !v); setCameraReps(0); }}
          >
            <Accessibility size={14} />
            {useAlt ? 'Using Seated / Gentle Alternative' : 'Switch to Easier Alternative'}
          </button>
          <button className="alt-toggle" onClick={speakInstructions}>
            <Volume2 size={14} />
            {speaking ? 'Stop narration' : 'NOVA Coach'}
          </button>
        </div>
        {voiceNote && <p className="inline-note">{voiceNote}</p>}

        {/* Progress Ring & Instructions */}
        <div className="workout-grid">
          <div className="progress-ring-card">
            <svg viewBox="0 0 140 140" className="progress-ring-svg">
              <circle cx="70" cy="70" r="58" stroke="rgba(255,255,255,0.12)" strokeWidth="10" fill="none" />
              <circle
                cx="70"
                cy="70"
                r="58"
                stroke={meta.color}
                strokeWidth="10"
                fill="none"
                strokeLinecap="round"
                strokeDasharray={364.4}
                strokeDashoffset={364.4 * (1 - pct / 100)}
                transform="rotate(-90 70 70)"
              />
            </svg>
            <div className="progress-ring-center">
              <strong>{resting ? `${restLeft}s` : `${progress}/${mission.targetValue}`}</strong>
              <span>{resting ? 'Rest interval' : mission.unitLabel}</span>
            </div>
            <div className="workout-controls">
              {mission.mode === 'timer' ? (
                <button
                  className="gold-btn"
                  disabled={resting || done}
                  onClick={() => {
                    soundEngine.ensureStarted();
                    setRunning((r) => !r);
                  }}
                >
                  {running ? <Pause size={15} /> : <Play size={15} />}
                  {running ? 'Pause' : progress > 0 && !done ? 'Resume' : 'Start Timer'}
                </button>
              ) : (
                <button className="gold-btn" onClick={() => addRep()} disabled={done || resting}>
                  <Play size={15} />
                  {done ? 'Target Reached' : 'Confirm 1 Rep'}
                </button>
              )}
              <button
                className="ghost-btn"
                onClick={() => {
                  setRunning(false);
                  setResting(true);
                  setRestLeft(mission.restSeconds);
                }}
              >
                Take {mission.restSeconds}s Rest
              </button>
              <button
                className="ghost-btn"
                onClick={() => {
                  setRunning(false);
                  setResting(false);
                  setCameraReps(0);
                  setProgress(0);
                }}
                title="Reset"
              >
                <RotateCcw size={14} />
              </button>
            </div>
          </div>

          <div className="workout-details">
            <h4>{useAlt ? mission.alternativeName : 'How to Perform'}</h4>
            <ol className="instruction-list">
              {activeInstructions.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ol>

            <div className="why-box">
              <strong>Why selected:</strong> {mission.whySelected}
              <div className="source-chips">
                {mission.sourceIds.map((id) => {
                  const s = getSourceById(id);
                  return s ? (
                    <a key={id} href={s.url} target="_blank" rel="noreferrer" className="source-chip">
                      {id} · {s.short_citation}
                    </a>
                  ) : null;
                })}
              </div>
            </div>

            <div className="safety-box">
              <AlertTriangle size={14} />
              <span>{mission.safetyNote}</span>
            </div>

            {/* Optional Local MediaPipe Camera Pointer */}
            {mission.mode === 'reps' && <div className="camera-toggle-row">
              <button
                className={`alt-toggle ${inputMode === 'camera' ? 'is-on' : ''}`}
                onClick={() => {
                  const next = inputMode === 'camera' ? 'keyboard' : 'camera';
                  setInputMode(next);
                  setMethod(next === 'camera' ? 'pose_pointer' : mission.mode === 'timer' ? 'timer' : 'manual');
                }}
              >
                <CameraIcon size={14} />
                {inputMode === 'camera' ? 'Disable Local Camera Pointer' : 'Optional Local Camera Pointer'}
              </button>
            </div>}
            {mission.mode === 'reps' && !resting && inputMode === 'camera' && (
              <div className="local-cam-wrap">
                <Camera seatedExtension={seatedExtension} activate={() => addRep(true)} pause={() => setRunning(false)} />
              </div>
            )}
          </div>
        </div>

        {/* Bottom Confirmation */}
        <div className="modal-footer-actions">
          <button
            className="ghost-btn"
            onClick={() => {
              setRunning(false);
              setOverlay(null);
            }}
          >
            <Square size={14} /> Stop &amp; Return
          </button>
          <button className="gold-btn is-lg" onClick={handleFinish}>
            <CheckCircle2 size={16} />
            {done
              ? 'Channel Energy & Restore World'
              : `Confirm Complete & Channel Energy (${progress}/${mission.targetValue})`}
          </button>
        </div>
      </div>
    </div>
  );
}
