import React, { useEffect, useRef, useState } from 'react';
import {
  Backpack,
  Clock,
  Compass,
  Dumbbell,
  Flame,
  Map as MapIcon,
  Menu,
  Mic,
  Mountain,
  Pause,
  Sparkles,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';
import { soundEngine } from '../game/audio';
import { CHAPTER_ATLAS, DAWN_ATOLL_MISSIONS, levelFromXp } from '../game/data';
import { playerBus } from '../game/playerBus';
import { useGameStore } from '../state/gameStore';
import { BONUS_SHARDS, CRYSTAL_ISLAND, CRYSTAL_SHRINE_POS, BEACON_POS, MAIN_ISLAND } from '../scene/worldLayout';

/** Live 2D canvas minimap showing islands, bridge state, beacon, crystal, player arrow & quest beacon */
function MiniMap() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const world = useGameStore((s) => s.preview || s.world);
  const collectedShards = useGameStore((s) => s.collectedShards);

  useEffect(() => {
    const id = window.setInterval(() => {
      const c = canvasRef.current;
      if (!c) return;
      const ctx = c.getContext('2d');
      if (!ctx) return;
      const w = c.width;
      const h = c.height;
      ctx.clearRect(0, 0, w, h);

      // Map world coordinates to minimap pixels
      const toPx = (wx: number, wz: number): [number, number] => [
        ((wx + 16) / 36) * w,
        ((wz + 14) / 28) * h,
      ];

      // Subtle sky ring bg
      ctx.fillStyle = 'rgba(10, 29, 36, 0.72)';
      ctx.fillRect(0, 0, w, h);

      // Main Island
      const [mx, my] = toPx(MAIN_ISLAND.x, MAIN_ISLAND.z);
      ctx.fillStyle = world.step >= 4 ? 'rgba(90, 200, 128, 0.78)' : 'rgba(65, 148, 112, 0.72)';
      ctx.beginPath();
      ctx.arc(mx, my, (MAIN_ISLAND.radius / 36) * w, 0, Math.PI * 2);
      ctx.fill();

      // Crystal Island
      const [cx, cy] = toPx(CRYSTAL_ISLAND.x, CRYSTAL_ISLAND.z);
      ctx.beginPath();
      ctx.arc(cx, cy, (CRYSTAL_ISLAND.radius / 36) * w, 0, Math.PI * 2);
      ctx.fill();

      // Bridge line
      const [blx, bly] = toPx(1.9, 0.14);
      const [brx, bry] = toPx(6.7, -0.1);
      ctx.strokeStyle = world.step >= 2 ? '#f6d58e' : 'rgba(255,215,120,0.28)';
      ctx.lineWidth = world.step >= 2 ? 5 : 2;
      ctx.setLineDash(world.step >= 2 ? [] : [3, 3]);
      ctx.beginPath();
      ctx.moveTo(blx, bly);
      ctx.lineTo(brx, bry);
      ctx.stroke();
      ctx.setLineDash([]);

      // Beacon marker
      const [bx, by] = toPx(BEACON_POS[0], BEACON_POS[2]);
      ctx.fillStyle = world.step >= 4 ? '#7affea' : '#f5c66c';
      ctx.beginPath();
      ctx.arc(bx, by, 4, 0, Math.PI * 2);
      ctx.fill();

      // Crystal marker
      if (world.step < 3) {
        const [kx, ky] = toPx(CRYSTAL_SHRINE_POS[0], CRYSTAL_SHRINE_POS[2]);
        ctx.fillStyle = '#62ffd4';
        ctx.beginPath();
        ctx.arc(kx, ky, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Bonus shards
      for (const sh of BONUS_SHARDS) {
        if (collectedShards.includes(sh.id)) continue;
        const [sx, sy] = toPx(sh.x, sh.z);
        ctx.fillStyle = '#67e8f9';
        ctx.fillRect(sx - 1.5, sy - 1.5, 3, 3);
      }

      // Pulsing Quest Target
      const [qx, qy] = toPx(playerBus.questTarget[0], playerBus.questTarget[2]);
      const pulse = 5 + Math.sin(performance.now() * 0.006) * 2.2;
      ctx.strokeStyle = 'rgba(255, 224, 136, 0.9)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(qx, qy, pulse, 0, Math.PI * 2);
      ctx.stroke();

      // Player directional arrow
      const [px, py] = toPx(playerBus.x, playerBus.z);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(-playerBus.yaw + Math.PI);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(0, -5);
      ctx.lineTo(3.5, 4);
      ctx.lineTo(0, 2);
      ctx.lineTo(-3.5, 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }, 90);
    return () => clearInterval(id);
  }, [world.step, collectedShards]);

  return <canvas ref={canvasRef} width={132} height={100} className="minimap-canvas" />;
}

/** Mobile virtual thumbstick */
function TouchControls({ onInteract }: { onInteract: () => void }) {
  const knobRef = useRef<HTMLDivElement>(null);
  const origin = useRef<{ x: number; y: number } | null>(null);

  const onStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    origin.current = { x: t.clientX, y: t.clientY };
  };
  const onMove = (e: React.TouchEvent) => {
    if (!origin.current) return;
    const t = e.touches[0];
    const dx = Math.max(-36, Math.min(36, t.clientX - origin.current.x));
    const dy = Math.max(-36, Math.min(36, t.clientY - origin.current.y));
    playerBus.joystickX = dx / 36;
    playerBus.joystickY = -dy / 36;
    if (knobRef.current) knobRef.current.style.transform = `translate(${dx}px, ${dy}px)`;
  };
  const onEnd = () => {
    origin.current = null;
    playerBus.joystickX = 0;
    playerBus.joystickY = 0;
    if (knobRef.current) knobRef.current.style.transform = 'translate(0, 0)';
  };

  return (
    <div className="touch-controls">
      <div className="joystick-base" onTouchStart={onStart} onTouchMove={onMove} onTouchEnd={onEnd}>
        <div ref={knobRef} className="joystick-knob" />
      </div>
      <div className="touch-actions">
        <button className="touch-btn" onClick={() => { playerBus.jumpRequested = true; }}>
          Jump
        </button>
        <button className="touch-btn is-gold" onClick={onInteract}>
          Act
        </button>
      </div>
    </div>
  );
}

export default function GameHUD() {
  const {
    profile,
    world,
    preview,
    xp,
    energy,
    vitalis,
    kingdomRestoration,
    missionPhase,
    audio,
    language,
    setAudio,
    setOverlay,
    openMainMenu,
    startMissionWorkout,
    beginMission,
    deferMission,
    declineMission,
    pauseMission,
    sarvamAvailable,
  } = useGameStore();

  const activeWorld = preview || world;
  const chapter = CHAPTER_ATLAS[activeWorld.chapter] || CHAPTER_ATLAS[0];
  const { level, progress } = levelFromXp(xp);
  const currentMission = DAWN_ATOLL_MISSIONS[activeWorld.step];

  const [nearby, setNearby] = useState<{ label: string; action: string } | null>(null);
  const [fps, setFps] = useState(60);

  useEffect(() => {
    const id = window.setInterval(() => {
      if (playerBus.nearbyId && playerBus.nearbyLabel && playerBus.nearbyAction) {
        setNearby({ label: playerBus.nearbyLabel, action: playerBus.nearbyAction });
      } else {
        setNearby(null);
      }
      setFps(playerBus.fps);
    }, 120);
    return () => clearInterval(id);
  }, []);

  const totalEnergy = energy.earth + energy.wind + energy.strength + energy.recovery + energy.stability;

  const handlePrimaryAction = () => {
    if (nearby) {
      if (activeWorld.step >= 4) setOverlay('atlas');
      else startMissionWorkout(activeWorld.step);
    } else if (activeWorld.step < 4) {
      startMissionWorkout(activeWorld.step);
    } else {
      setOverlay('atlas');
    }
  };

  return (
    <div className="hud-root" aria-label="Game HUD">
      {/* Top-Left: Player Avatar, Level, XP & Elemental Energy */}
      <div className="hud-top-left glass-chip">
        <div className="hud-avatar" style={{ background: profile?.color || '#e5a95e' }}>
          {(profile?.name || 'S')[0].toUpperCase()}
        </div>
        <div className="hud-player-info">
          <div className="hud-player-row">
            <strong>{profile?.name || 'Skylark'}</strong>
            <span className="hud-lvl">LVL {level}</span>
          </div>
          <div className="hud-xp-track">
            <div className="hud-xp-fill" style={{ width: `${Math.max(6, Math.round(progress * 100))}%` }} />
          </div>
          <div className="hud-energy-row">
            <span title="Earth Energy"><Mountain size={11} color="#6ee7a8" /> {energy.earth}</span>
            <span title="Wind Energy"><Wind size={11} color="#67e8f9" /> {energy.wind}</span>
            <span title="Strength Energy"><Flame size={11} color="#fbbf24" /> {energy.strength}</span>
            <span title="Recovery Energy"><Sparkles size={11} color="#f9a8d4" /> {energy.recovery}</span>
            <span title="Vitalis Energy Generated"><Sparkles size={11} color="#fbbf24" /> {vitalis}</span>
          </div>
        </div>
      </div>

      {/* Left Side: Compact Active Quest Tracker */}
      <div className="hud-quest-card glass-chip">
        <div className="hud-quest-eyebrow">
          <Compass size={12} /> {preview ? 'DEMO PREVIEW' : 'ACTIVE QUEST'}
        </div>
        <div className="hud-quest-title">
          {currentMission ? currentMission.title : 'Dawn Atoll Restored!'}
        </div>
        <p className="hud-quest-desc">
          {currentMission
            ? currentMission.subtitle
            : 'All landmarks shine bright. Collect Wind Shards or open the Realm Atlas.'}
        </p>
        <div className="hud-quest-progress">
          <div className="hud-quest-bar">
            <div className="hud-quest-bar-fill" style={{ width: `${(activeWorld.step / 4) * 100}%` }} />
          </div>
          <span>{activeWorld.step}/4 · {kingdomRestoration}% Restored</span>
        </div>
      </div>

      {/* Top-Right: Interactive Minimap + Realm Title + Pause/Menu */}
      <div className="hud-top-right">
        <div className="minimap-shell glass-chip" onClick={() => setOverlay('atlas')} title="Open Realm Atlas">
          <MiniMap />
          <div className="minimap-caption">
            <span>{chapter.realm}</span>
            <span className="fps-pill">{fps} FPS</span>
          </div>
        </div>
        <div className="hud-top-actions">
          <button
            className="hud-icon-btn"
            aria-label="Toggle Mute"
            onClick={() => setAudio({ muted: !audio.muted })}
            title={audio.muted ? 'Unmute Audio' : 'Mute Audio'}
          >
            {audio.muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>
          <button
            className="hud-icon-btn"
            aria-label="Open Inventory"
            onClick={() => setOverlay('inventory')}
            title="Inventory"
          >
            <Backpack size={16} />
          </button>
          <button
            className="hud-icon-btn"
            aria-label="Open Realm Atlas"
            onClick={() => setOverlay('atlas')}
            title="Realm Atlas"
          >
            <MapIcon size={16} />
          </button>
          <button
            className="hud-icon-btn"
            aria-label="Pause Menu"
            onClick={openMainMenu}
            title="Main Menu (Esc)"
          >
            <Menu size={16} />
          </button>
        </div>
      </div>

      {/* Bottom-Center: Contextual Prompt & Quick Action Bar */}
      <div className="hud-bottom-center">
        {nearby && (
          <button className="interact-prompt" onClick={handlePrimaryAction}>
            <span className="key-cap">E</span>
            <span>{nearby.action}</span>
          </button>
        )}
        <div className="hud-action-bar glass-chip">
          <button className="ability-btn is-active" onClick={handlePrimaryAction} title="Start Active Exercise Mission">
            <Dumbbell size={16} />
            <span>{activeWorld.step < 4 ? 'Mission' : 'Atlas'}</span>
          </button>
          <button className="ability-btn" onClick={() => setOverlay('research')} title="Research Library">
            <Sparkles size={16} />
            <span>Library</span>
          </button>
          <button className="ability-btn" onClick={() => setOverlay('dailyRestoration')} title="Daily Restoration">
            <Clock size={16} />
            <span>Daily</span>
          </button>
          <button className="ability-btn" onClick={() => { playerBus.jumpRequested = true; }} title="Jump (Space)">
            <Wind size={16} />
            <span>Jump</span>
          </button>
          <div className="energy-pill" title="Total Exercise-Generated Energy">
            <Flame size={13} color="#ffd166" />
            <span>{totalEnergy}</span>
          </div>
          <button className="ability-btn" onClick={openMainMenu} title="Pause">
            <Pause size={15} />
          </button>
        </div>
      </div>

      {/* Bottom-Right: Glowing NOVA Voice Companion Orb */}
      <div className="hud-bottom-right">
        <button
          className={`nova-orb-btn ${sarvamAvailable ? 'is-live' : ''}`}
          onClick={() => {
            soundEngine.ensureStarted();
            soundEngine.playUiClick();
            setOverlay('nova');
          }}
          aria-label="Open NOVA Voice Companion"
        >
          <span className="nova-orb-ring" />
          <Mic size={19} />
          <span className="nova-orb-meta">
            <strong>NOVA</strong>
            <small>{language.split('-')[0].toUpperCase()} · {sarvamAvailable ? 'LIVE' : 'AI'}</small>
          </span>
        </button>
      </div>

      {/* Mobile Touch Controls */}
      <TouchControls onInteract={handlePrimaryAction} />
    </div>
  );
}
