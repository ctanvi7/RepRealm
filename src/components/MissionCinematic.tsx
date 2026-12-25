import React, { useEffect } from 'react';
import { Compass, Play, Pause, Clock, X, ArrowRight, Sparkles } from 'lucide-react';
import { soundEngine } from '../game/audio';
import { DAWN_ATOLL_MISSIONS, ENERGY_META } from '../game/data';
import { playerBus } from '../game/playerBus';
import { useGameStore } from '../state/gameStore';

const metaColor = (t: string) => {
  if (t === '#6ee7a8') return '110,231,168';
  if (t === '#67e8f9') return '103,232,249';
  return '251,191,36';
};

export default function MissionCinematic() {
  const {
    world,
    preview,
    setOverlay,
    beginMission,
    deferMission,
    declineMission,
    pauseMission,
  } = useGameStore();

  const activeWorld = preview || world;
  const mission = DAWN_ATOLL_MISSIONS[activeWorld.step];
  const meta = mission ? ENERGY_META[mission.energyType] : null;

  if (!mission || !meta) return null;

  return (
    <div className="overlay-backdrop mission-cinematic" role="dialog" aria-modal={true} aria-label={mission.title}>
      <div className="glass-modal mission-modal">
        <div className="mission-head">
          <div className="mission-icon" style={{ background: `rgba(${metaColor(meta.color)}, 0.15)`, border: `1px solid ${meta.color}55`, color: meta.color }}>
            <Compass size={18} />
          </div>
          <div>
            <span className="modal-eyebrow">AUTONOMOUS MISSION · VITALIS RESTORATION</span>
            <h2>{mission.title}</h2>
            <p className="modal-subtitle">{mission.subtitle}</p>
          </div>
        </div>

        {/* Why it matters */}
        <div className="mission-why">
          <strong style={{ color: meta.color }}>Why this matters:</strong> {mission.whySelected}
        </div>

        {/* Exercise & reward */}
        <div className="mission-grid">
          <div className="mission-card">
            <div className="mission-label">Required Exercise</div>
            <div className="mission-exercise">
              {mission.anim === 'squat' ? 'Squats (or Sit-to-Stand)' : mission.anim === 'march' ? 'Marching in Place' : mission.anim === 'stretch' ? 'Shoulder Rolls & Reach (Arm Raises)' : 'Personalized Strength Challenge'}
            </div>
            <div className="mission-detail">{mission.mode === 'reps' ? `${mission.targetValue} reps` : `${mission.targetValue} seconds`}</div>
            <div className="mission-alt">{mission.alternativeName}</div>
          </div>
          <div className="mission-card">
            <div className="mission-label">Reward &amp; Restoration</div>
            <div className="mission-detail">{meta.label} +{mission.energyReward} · XP +{mission.xpReward}</div>
            <div className="mission-detail" style={{ color: '#fff6de' }}>Vitalis +{mission.vitalisReward}</div>
            <div className="mission-detail" style={{ color: '#62ffd4' }}>Kingdom Restoration +{mission.restorationReward}%</div>
            <div className="mission-effect">{mission.worldEffect}</div>
          </div>
        </div>

        {/* Navigation marker hint */}
        <div className="mission-nav">
          <span className="nav-dot" />
          Navigation marker active on your compass — move toward the highlighted waypoint.
        </div>

        <div className="modal-footer-actions mission-actions">
          <button className="ghost-btn" onClick={() => { setOverlay(null); pauseMission(); }}>
            <Pause size={15} /> Pause Adventure
          </button>
          <button className="ghost-btn" onClick={() => deferMission(600)}>
            <Clock size={15} /> Defer 10 min
          </button>
          <button className="ghost-btn" onClick={() => { setOverlay(null); declineMission(); }}>
            <X size={15} /> Set Aside
          </button>
          <button className="gold-btn is-lg" onClick={() => beginMission()}>
            <Play size={16} /> Begin Vitalis Workout
          </button>
        </div>
      </div>
    </div>
  );
}
