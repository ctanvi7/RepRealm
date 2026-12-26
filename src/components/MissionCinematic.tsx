import React, { useEffect } from 'react';
import { Compass, Clock, Sparkles } from 'lucide-react';
import { DAWN_ATOLL_MISSIONS, ENERGY_META } from '../game/data';
import { useGameStore } from '../state/gameStore';

/** A brief, non-blocking quest arrival prompt; readiness is always explicit. */
export default function MissionCinematic() {
  const { world, preview, setOverlay, beginMission, deferMission } = useGameStore();
  const activeWorld = preview || world;
  const mission = DAWN_ATOLL_MISSIONS[activeWorld.step];
  if (!mission) return null;
  const meta = ENERGY_META[mission.energyType];

  useEffect(() => {
    window.dispatchEvent(new CustomEvent('reprealm:mission-arrival', { detail: { missionId: mission.id } }));
  }, [mission.id]);

  return (
    <aside className="quest-arrival" role="region" aria-label={`Quest discovered: ${mission.title}`}>
      <div className="quest-arrival-top">
        <span className="quest-arrival-icon" style={{ color: meta.color }}><Compass size={17}/></span>
        <div><span>NEW OBJECTIVE · CHAPTER I</span><strong>{mission.title}</strong></div>
        <Sparkles size={15} className="quest-arrival-spark"/>
      </div>
      <p>{mission.subtitle}</p>
      <div className="quest-arrival-objective">
        <span>{mission.anim === 'squat' ? 'Squat / sit-to-stand' : mission.anim === 'march' ? 'Gentle marching' : mission.anim === 'stretch' ? 'Shoulder mobility' : 'Wall press'}</span>
        <span>{mission.mode === 'reps' ? `${mission.targetValue} movements` : `${mission.targetValue} seconds`}</span>
      </div>
      <div className="quest-arrival-actions">
        <button className="gold-btn" onClick={() => beginMission()}>I'm ready</button>
        <button className="ghost-btn" onClick={() => deferMission(30)}><Clock size={14}/> Wait</button>
        <button className="workout-hud-link" onClick={() => setOverlay('howto')}>Details</button>
      </div>
      <small>NOVA will demonstrate first. Movement begins only after your readiness confirmation.</small>
    </aside>
  );
}
