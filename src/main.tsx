import React, { useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import GameHUD from './components/GameHUD';
import LoadingScreen from './components/LoadingScreen';
import MainMenu from './components/MainMenu';
import NovaGuardian from './components/NovaGuardian';
import {
  AchievementsOverlay,
  CelebrationOverlay,
  HowToPlayOverlay,
  InventoryOverlay,
  ProfileOverlay,
  RealmAtlasOverlay,
  ResearchOverlay,
  SettingsOverlay,
} from './components/Overlays';
import WorkoutOverlay from './components/WorkoutOverlay';
import IntroCinematic from './components/IntroCinematic';
import MissionCinematic from './components/MissionCinematic';
import DailyRestoration from './components/DailyRestoration';
import { soundEngine } from './game/audio';
import { getApiBase } from './game/apiBase';
import WorldScene from './scene/WorldScene';
import { useGameStore } from './state/gameStore';
import './style.css';

function App() {
  const screen = useGameStore((s) => s.screen);
  const overlay = useGameStore((s) => s.overlay);
  const toast = useGameStore((s) => s.toast);
  const setSarvamAvailable = useGameStore((s) => s.setSarvamAvailable);

  // Check backend health once on startup (public guest access ready)
  useEffect(() => {
    const apiBase = getApiBase();
    fetch(`${apiBase}/health`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && typeof d.sarvam_configured === 'boolean') setSarvamAvailable(d.sarvam_configured);
      })
      .catch(() => setSarvamAvailable(false));
  }, [setSarvamAvailable]);

  // Global Escape handler: close overlay or toggle main menu
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        const s = useGameStore.getState();
        if (s.overlay === 'intro') {
          s.completeIntroCinematic();
        } else if (s.overlay === 'welcome') {
          s.completeWelcome();
        } else if (s.overlay) {
          s.setOverlay(null);
        } else if (s.screen === 'playing') {
          s.openMainMenu();
        } else if (s.screen === 'menu') {
          s.enterGameplay();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Unlock Web Audio cleanly on first interaction
  useEffect(() => {
    const unlock = () => soundEngine.ensureStarted();
    window.addEventListener('pointerdown', unlock, { once: true });
    return () => window.removeEventListener('pointerdown', unlock);
  }, []);

  return (
    <div className="game-viewport">
      {/* Persistent Full-Screen 3D World — NEVER reloads between menu and gameplay */}
      <WorldScene />
      <NovaGuardian />

      {/* Stage 1: Cinematic Loading Screen */}
      {screen === 'loading' && <LoadingScreen />}

      {/* Stage 2: Translucent Frosted Glass Main Menu */}
      {screen === 'menu' && overlay !== 'intro' && overlay !== 'welcome' && <MainMenu />}

      {/* Stage 3: Game-Native Minimal HUD */}
      {screen === 'playing' && overlay !== 'intro' && <GameHUD />}

      {/* Floating Game Overlays */}
      {overlay === 'workout' && <WorkoutOverlay />}
      {overlay === 'mission' && <MissionCinematic />}
      {overlay === 'welcome' && <IntroCinematic welcome />}
      {overlay === 'intro' && <IntroCinematic />}
      {overlay === 'atlas' && <RealmAtlasOverlay />}
      {overlay === 'profile' && <ProfileOverlay />}
      {overlay === 'research' && <ResearchOverlay />}
      {overlay === 'inventory' && <InventoryOverlay />}
      {overlay === 'achievements' && <AchievementsOverlay />}
      {overlay === 'settings' && <SettingsOverlay />}
      {overlay === 'howto' && <HowToPlayOverlay />}
      {overlay === 'celebration' && <CelebrationOverlay />}
      {overlay === 'dailyRestoration' && <DailyRestoration />}

      {/* Transient Reward / Status Toast */}
      {toast && overlay !== 'intro' && overlay !== 'welcome' && (
        <div className={`game-toast is-${toast.kind || 'info'}`} role="status" aria-live="polite">
          {toast.text}
        </div>
      )}
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
