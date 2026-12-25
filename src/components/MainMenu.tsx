import React from 'react';
import {
  Award,
  Backpack,
  BookOpen,
  Compass,
  HelpCircle,
  Map as MapIcon,
  Play,
  Settings,
  Sparkles,
  User,
} from 'lucide-react';
import { soundEngine } from '../game/audio';
import { CHAPTER_ATLAS, levelFromXp } from '../game/data';
import { OverlayMode, useGameStore } from '../state/gameStore';

export default function MainMenu() {
  const {
    profile,
    world,
    xp,
    enterGameplay,
    setOverlay,
    resetAllLocal,
  } = useGameStore();

  const { level, progress } = levelFromXp(xp);
  const currentRealm = CHAPTER_ATLAS[world.chapter] || CHAPTER_ATLAS[0];
  const hasSavedProgress = Boolean(profile) || world.step > 0 || xp > 0;

  const openPanel = (panel: OverlayMode) => {
    soundEngine.ensureStarted();
    soundEngine.playUiClick();
    setOverlay(panel);
  };

  const handleNewAdventure = () => {
    soundEngine.ensureStarted();
    soundEngine.playUiClick();
    if (hasSavedProgress) {
      if (!window.confirm('Start a fresh adventure? Your current local Dawn Atoll progress will be reset.')) {
        return;
      }
      resetAllLocal();
    }
    setOverlay('profile');
  };

  const menuItems: Array<{ label: string; icon: React.ReactNode; onClick: () => void; primary?: boolean; badge?: string }> = [
    {
      label: hasSavedProgress ? 'Continue Adventure' : 'Enter Dawn Atoll',
      icon: <Play size={16} />,
      onClick: enterGameplay,
      primary: true,
    },
    { label: 'New Adventure', icon: <Compass size={16} />, onClick: handleNewAdventure },
    { label: 'Realm Atlas', icon: <MapIcon size={16} />, onClick: () => openPanel('atlas') },
    { label: 'Fitness Profile', icon: <User size={16} />, onClick: () => openPanel('profile') },
    { label: 'Research Library', icon: <BookOpen size={16} />, onClick: () => openPanel('research'), badge: '29 sources' },
    { label: 'NOVA Companion', icon: <Sparkles size={16} />, onClick: () => openPanel('nova'), badge: 'AI Voice' },
    { label: 'Inventory', icon: <Backpack size={16} />, onClick: () => openPanel('inventory'), badge: `${world.inventory.length}/5` },
    { label: 'Achievements', icon: <Award size={16} />, onClick: () => openPanel('achievements') },
    { label: 'Settings', icon: <Settings size={16} />, onClick: () => openPanel('settings') },
    { label: 'How to Play', icon: <HelpCircle size={16} />, onClick: () => openPanel('howto') },
  ];

  return (
    <aside className="main-menu-shell" aria-label="RepRealm Main Menu">
      <div className="glass-menu-panel">
        <div className="menu-brand">
          <svg className="menu-crest" viewBox="0 0 64 64" fill="none" aria-hidden="true">
            <path d="M32 6 L50 32 L32 58 L14 32 Z" fill="rgba(98,255,212,0.22)" stroke="#f6d58e" strokeWidth="2" />
            <circle cx="32" cy="32" r="6" fill="#7affea" />
          </svg>
          <div>
            <h1 className="menu-title">RepRealm</h1>
            <p className="menu-subtitle">THE FLOATING KINGDOMS</p>
          </div>
        </div>

        {/* Player & Realm Status Pill */}
        <div className="menu-status-card">
          <div className="menu-status-top">
            <span className="realm-tag">{currentRealm.realm}</span>
            <span className="lvl-pill">LVL {level}</span>
          </div>
          <div className="menu-xp-bar">
            <div className="menu-xp-fill" style={{ width: `${Math.max(8, Math.round(progress * 100))}%` }} />
          </div>
          <div className="menu-status-bottom">
            <span>{world.step}/4 Landmarks Restored</span>
            <span>{xp} XP</span>
          </div>
        </div>

        {/* Navigation List */}
        <nav className="menu-list" aria-label="Game Menu">
          {menuItems.map((item) => (
            <button
              key={item.label}
              className={`menu-btn ${item.primary ? 'is-primary' : ''}`}
              onClick={item.onClick}
              onMouseEnter={() => soundEngine.playUiHover()}
            >
              <span className="menu-btn-icon">{item.icon}</span>
              <span className="menu-btn-label">{item.label}</span>
              {item.badge && <span className="menu-btn-badge">{item.badge}</span>}
            </button>
          ))}
        </nav>

        <div className="menu-footer-note">
          <span>Guest adventure ready · No login required</span>
        </div>
      </div>
    </aside>
  );
}
