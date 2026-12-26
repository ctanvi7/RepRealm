import { playSpeech } from '../game/speech.mjs';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Accessibility, Camera as CameraIcon, Pause, Volume2 } from 'lucide-react';
import Camera from '../Camera';
import { playerBus, AnimState } from '../game/playerBus';
import { soundEngine } from '../game/audio';
import { getApiBase } from '../game/apiBase';
import { DAWN_ATOLL_MISSIONS, ENERGY_META } from '../game/data';
import { useGameStore } from '../state/gameStore';

function readSessionValue(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}

/** Compact, non-blocking workout HUD. Optional detail is deliberately tucked away. */
export default function WorkoutOverlay() {
  const {
    activeMissionStep, preview, world, profile, language, token, inputMode,
    setOverlay, setInputMode, completeMissionWorkout, sarvamAvailable, pauseMission,
  } = useGameStore();
  const step = activeMissionStep ?? (preview || world).step;
  const mission = DAWN_ATOLL_MISSIONS[Math.min(step, DAWN_ATOLL_MISSIONS.length - 1)];
  const meta = ENERGY_META[mission.energyType];
  const sessionKey = `reprealm.workout.v5.${mission.id}`;
  const [useAlt, setUseAlt] = useState(() => { const saved = readSessionValue(`${sessionKey}.alt`); return saved === null ? profile?.position === 'Seated' : saved === '1'; });
  const [chairStand, setChairStand] = useState(false);
  const [progress, setProgress] = useState(() => Math.min(mission.targetValue, Math.max(0, Number(readSessionValue(sessionKey)) || 0)));
  const [secondsToStart, setSecondsToStart] = useState(() => Number(readSessionValue(sessionKey)) > 0 ? 0 : 3);
  const [cameraStatus, setCameraStatus] = useState('Camera off · manual controls available');
  const [formFeedback, setFormFeedback] = useState('');
  const [voiceNote, setVoiceNote] = useState('');
  const [speaking, setSpeaking] = useState(false);
  const [slowDemo, setSlowDemo] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [showPreview, setShowPreview] = useState(true);
  const completed = useRef(false);
  const narration = useRef<AbortController | null>(null);
  const playback = useRef<HTMLAudioElement | null>(null);

  const exercise = useMemo(() => {
    if (useAlt && step === 0) return 'seated_marching';
    if (useAlt && step === 1) return chairStand ? 'sit_to_stand' : 'seated_knee_extension';
    if (useAlt && step === 2) return 'seated_arm_raise';
    if (useAlt && step === 3) return 'seated_press';
    if (mission.anim === 'squat') return 'squat';
    if (mission.anim === 'march') return 'marching';
    if (mission.anim === 'stretch') return 'shoulder_mobility';
    if (mission.anim === 'interact') return 'wall_press';
    return 'squat';
  }, [mission.anim, step, useAlt, chairStand]);

  const exerciseLabel = useAlt ? mission.alternativeName : ({ squat: 'Squat', march: 'Gentle marching', stretch: 'Shoulder mobility', interact: 'Wall press' } as Record<string, string>)[mission.anim] || 'Guided movement';
  const done = progress >= mission.targetValue;
  const pct = Math.min(100, Math.round(progress / mission.targetValue * 100));
  const progressRef = useRef(progress);
  const recordProgress = (next: number) => {
    const bounded = Math.min(mission.targetValue, Math.max(0, next));
    if (bounded === progressRef.current) return false;
    progressRef.current = bounded;
    setProgress(bounded);
    try { localStorage.setItem(sessionKey, String(bounded)); } catch {}
    const charge = bounded / mission.targetValue;
    if (step === 0) playerBus.beaconCharge = Math.max(playerBus.beaconCharge, charge * 0.92);
    else if (step === 1) playerBus.bridgeCharge = Math.max(playerBus.bridgeCharge, charge * 0.94);
    else if (step === 2) playerBus.crystalCharge = Math.max(playerBus.crystalCharge, charge * 0.92);
    else if (step === 3) playerBus.heartCharge = Math.max(playerBus.heartCharge, charge);
    playerBus.energyPulse = 1;
    if (mission.mode === 'reps') {
      playerBus.anim = 'celebrate';
      playerBus.animTimer = 0.42;
    }
    return true;
  };

  useEffect(() => {
    const charge = progress / mission.targetValue;
    if (step === 0) playerBus.beaconCharge = Math.max(playerBus.beaconCharge, charge * 0.92);
    else if (step === 1) playerBus.bridgeCharge = Math.max(playerBus.bridgeCharge, charge * 0.94);
    else if (step === 2) playerBus.crystalCharge = Math.max(playerBus.crystalCharge, charge * 0.92);
    else if (step === 3) playerBus.heartCharge = Math.max(playerBus.heartCharge, charge);
  }, [mission.id]);

  useEffect(() => {
    const animation: AnimState = exercise === 'marching' ? 'march' :
      exercise === 'shoulder_mobility' ? 'stretch' :
      exercise === 'wall_press' ? 'wall_press' : exercise as AnimState;
    playerBus.exerciseAnim = animation;
    playerBus.anim = animation;
    playerBus.animTimer = 0;
    playerBus.controlsEnabled = false;
    return () => {
      if (!completed.current) {
        playerBus.anim = 'idle';
        playerBus.exerciseAnim = 'idle';
        playerBus.animTimer = 0;
      }
    };
  }, [exercise]);

  useEffect(() => {
    if (mission.mode === 'timer' && secondsToStart === 3) {
      window.dispatchEvent(new CustomEvent('reprealm:motion-feedback', {
        detail: { text: "Three, two, one. Begin when you're ready." },
      }));
    }
  }, [mission.id, mission.mode]);

  useEffect(() => {
    if (mission.mode !== 'timer') return;
    if (secondsToStart > 0) {
      const id = window.setTimeout(() => setSecondsToStart(v => Math.max(0, v - 1)), 1000);
      return () => clearTimeout(id);
    }
    // Accumulate visible wall-clock time so a slow render loop does not
    // stretch a timer mission; hidden tabs do not accrue completion time.
    let activeMs = progressRef.current * 1000;
    let lastTick = Date.now();
    const id = window.setInterval(() => {
      const now = Date.now();
      if (!document.hidden) activeMs += now - lastTick;
      lastTick = now;
      recordProgress(Math.floor(activeMs / 1000));
    }, 250);
    return () => clearInterval(id);
  }, [mission.mode, mission.targetValue, secondsToStart]);

  useEffect(() => {
    if (!done || completed.current) return;
    completed.current = true;
    soundEngine.playRepTick();
    const result = completeMissionWorkout({
      missionId: mission.id,
      method: preview ? 'Demonstration preview' : mission.mode === 'timer'
        ? 'Timer-based self-paced activity'
        : inputMode === 'camera' && (!useAlt || step === 1)
          ? 'On-device exercise-specific pose analysis'
          : 'Player-confirmed manual mode (not camera-verified)',
      alternativeUsed: useAlt,
    });
    try { localStorage.removeItem(sessionKey); localStorage.removeItem(`${sessionKey}.alt`); } catch {}
    if (result.awarded) soundEngine.playQuestComplete();
  }, [done, completeMissionWorkout, mission.id, mission.mode, preview, inputMode, useAlt, sessionKey]);

  const confirmRep = () => {
    const count = progressRef.current + 1;
    if (!recordProgress(count)) return;
    soundEngine.playRepTick();
    window.dispatchEvent(new CustomEvent('reprealm:rep-counted', {
      detail: { count, target: mission.targetValue },
    }));
  };
  const addManual = () => {
    if (done || mission.mode !== 'reps' || inputMode === 'camera' && (!useAlt || step === 1)) return;
    confirmRep();
  };
  const onCameraRep = (event: any) => {
    if (done || event?.type !== 'rep') return;
    confirmRep();
  };

  const stopNarration = () => {
    narration.current?.abort();
    narration.current = null;
    playback.current?.pause();
    playback.current = null;
    soundEngine.setDucked(false);
    setSpeaking(false);
  };
  useEffect(() => stopNarration, []);

  useEffect(() => {
    if (mission.mode !== 'reps' || done) return;
    const id = window.setTimeout(() => { void speakInstructions(); }, 450);
    return () => window.clearTimeout(id);
  }, [mission.id, exercise]);

  const speakInstructions = async () => {
    if (speaking) { stopNarration(); return; }
    if (!sarvamAvailable && !token) {
      setVoiceNote('NOVA voice is offline. The exercise guidance is available in the optional details.');
      return;
    }
    const controller = new AbortController();
    narration.current = controller;
    setSpeaking(true);
    soundEngine.setDucked(true);
    const instructions = (useAlt ? mission.alternativeInstructions : mission.instructions).join(' ');
    try {
      const apiBase = getApiBase();
      const endpoint = token ? `${apiBase}/voice/speak` : `${apiBase}/guest/voice/speak`;
      const response = await fetch(endpoint, {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ text: `${mission.title}. ${instructions}`, language }),
      });
      if (!response.ok) throw new Error('Voice service unavailable');
      const data = await response.json();
      if (controller.signal.aborted) return;
      const audio = new Audio(`data:audio/wav;base64,${data.audio}`);
      playback.current = audio;
      audio.onended = stopNarration;
      audio.addEventListener('speechinterrupted', stopNarration, { once: true });
      audio.onerror = () => { setVoiceNote('Voice playback failed.'); stopNarration(); };
      await playSpeech(audio);
    } catch {
      if (!controller.signal.aborted && !(error instanceof DOMException && error.name === 'AbortError')) setVoiceNote('NOVA could not reach the voice service.');
      if (narration.current === controller) stopNarration();
    }
  };

  useEffect(() => {
    playerBus.demoSpeed = slowDemo ? 0.58 : 1;
    return () => { playerBus.demoSpeed = 1; };
  }, [slowDemo]);

  useEffect(() => {
    const repeat = () => { void speakInstructions(); };
    const slow = () => {
      setSlowDemo(true);
      setVoiceNote('NOVA slowed the character demonstration.');
    };
    const easier = () => {
      setUseAlt(true);
      setInputMode('keyboard');
      setVoiceNote('Accessible movement selected. Use the gentle instructions and confirm each completed movement.');
    };
    window.addEventListener('reprealm:repeat-demonstration', repeat);
    window.addEventListener('reprealm:slow-demonstration', slow);
    window.addEventListener('reprealm:easier-exercise', easier);
    return () => {
      window.removeEventListener('reprealm:repeat-demonstration', repeat);
      window.removeEventListener('reprealm:slow-demonstration', slow);
      window.removeEventListener('reprealm:easier-exercise', easier);
    };
  }, [speaking, sarvamAvailable, token, language, useAlt, mission.id]);

  const pause = () => {
    stopNarration();
    pauseMission();
  };

  return (
    <section className="workout-hud" aria-label="Active movement quest">
      <div className="workout-hud-top">
        <div className="workout-hud-mark" style={{ color: meta.color }}>✦</div>
        <div className="workout-hud-heading">
          <span>VITALIS QUEST · {meta.label.toUpperCase()}</span>
          <strong>{mission.title}</strong>
          <small>{exerciseLabel}</small>
        </div>
        <button className="workout-hud-icon" onClick={pause} aria-label="Pause adventure" title="Pause adventure"><Pause size={16}/></button>
      </div>
      <div className="workout-hud-progress" aria-label={`${progress} of ${mission.targetValue} ${mission.unitLabel}`}>
        <div><strong>{progress}</strong><span> / {mission.targetValue} {mission.unitLabel}</span></div>
        <div className="workout-hud-track"><span style={{ width: `${pct}%`, background: meta.color }} /></div>
      </div>
      <div className="workout-hud-primary-instructions">
        <strong>WATCH THE GUARDIAN · THEN FOLLOW AT YOUR PACE</strong>
        <p>{(useAlt ? mission.alternativeInstructions : mission.instructions).join(' ')}</p>
      </div>
      {mission.mode === 'timer' ? (
        <p className="workout-hud-status">{secondsToStart > 0 ? `NOVA countdown · ${secondsToStart}` : 'Timer mode · self-paced, not camera-verified. Move comfortably.'}</p>
      ) : (
        <p className="workout-hud-status">{inputMode === 'camera' && (!useAlt || step === 1) ? cameraStatus : 'Manual mode · self-confirmed, not camera-verified'}</p>
      )}
      <div className="workout-hud-actions">
        {mission.mode === 'reps' && (inputMode !== 'camera' || useAlt && step !== 1) && (
          <button className="workout-hud-action" disabled={done} onClick={addManual}>Confirm completed movement</button>
        )}
        {mission.mode === 'reps' && (
          <button className={`workout-hud-action ${inputMode === 'camera' ? 'is-active' : ''}`} onClick={() => setInputMode(inputMode === 'camera' ? 'keyboard' : 'camera')}>
            <CameraIcon size={14}/>{inputMode === 'camera' ? 'Camera on' : 'Enable camera'}
          </button>
        )}
        <button className="workout-hud-action" onClick={speakInstructions}><Volume2 size={14}/>{speaking ? 'Stop NOVA' : 'Hear guidance'}</button>
        <button className={`workout-hud-action ${slowDemo ? 'is-active' : ''}`} onClick={() => setSlowDemo(v => !v)}>{slowDemo ? 'Normal demo speed' : 'Slow demonstration'}</button>
        <button className={`workout-hud-action ${useAlt ? 'is-active' : ''}`} onClick={() => { setUseAlt(v => { const next = !v; try { localStorage.setItem(`${sessionKey}.alt`, next ? '1' : '0'); } catch {} return next; }); setInputMode('keyboard'); }}>
          <Accessibility size={14}/>{useAlt ? 'Accessible mode' : 'Easier option'}
        </button>
      </div>
      {mission.mode === 'reps' && inputMode === 'camera' && (!useAlt || step === 1) && (
        <Camera
        exercise={exercise}
        activate={onCameraRep}
        onStatus={(status) => {
          setCameraStatus(status);
          if (/permission.*(denied|not granted)|camera access is not available|camera unavailable/i.test(status)) {
            setInputMode('keyboard');
          }
        }}
        onFeedback={(feedback) => { setFormFeedback(feedback); window.dispatchEvent(new CustomEvent('reprealm:motion-feedback', { detail: { text: feedback } })); }}
        showPreview={showPreview}
      />
      )}
      {mission.mode === 'reps' && inputMode === 'camera' && (!useAlt || step === 1) && (
        <button className="workout-hud-link" onClick={() => setShowPreview(v => !v)}>{showPreview ? 'Minimize camera preview' : 'Show camera preview'}</button>
      )}
      {useAlt && step === 1 && (
        <div className="workout-hud-actions" aria-label="Accessible movement choice">
          <button className={`workout-hud-action ${!chairStand ? 'is-active' : ''}`} onClick={() => setChairStand(false)}>Seated knee extension</button>
          <button className={`workout-hud-action ${chairStand ? 'is-active' : ''}`} onClick={() => setChairStand(true)}>Supported sit-to-stand</button>
        </div>
      )}
      {formFeedback && <p className="workout-hud-form-feedback" role="status">{formFeedback}</p>}
      {voiceNote && <p className="workout-hud-note" role="status">{voiceNote}</p>}
      <details className="workout-hud-details" open={showDetails} onToggle={e => setShowDetails((e.currentTarget as HTMLDetailsElement).open)}>
        <summary>Exercise guidance &amp; safety</summary>
        <p>{(useAlt ? mission.alternativeInstructions : mission.instructions).join(' ')}</p>
        <small>{mission.safetyNote}</small>
        <small>Why this activity: {mission.whySelected}</small>
        <small>Reward: {mission.energyReward} {meta.label} · {mission.xpReward} XP · {mission.vitalisReward} Vitalis</small>
        <small>Research references: {mission.sourceIds.join(', ')}</small>
      </details>
      {done && <p className="workout-hud-complete" role="status">Energy channelled · the realm is responding…</p>}
    </section>
  );
}
