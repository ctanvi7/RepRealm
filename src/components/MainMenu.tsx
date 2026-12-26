import React from 'react';
import {
  Award, Backpack, BookOpen, Compass, HelpCircle, Map as MapIcon,
  Play, Settings, User,
} from 'lucide-react';
import { soundEngine } from '../game/audio';
import { CHAPTER_ATLAS, levelFromXp } from '../game/data';
import { LanguageCode, OverlayMode, useGameStore } from '../state/gameStore';

export default function MainMenu() {
  const { profile, world, xp, enterGameplay, setOverlay, resetAllLocal, language, setLanguage } = useGameStore();
  const { level, progress } = levelFromXp(xp);
  const currentRealm = CHAPTER_ATLAS[world.chapter] || CHAPTER_ATLAS[0];
  const hasSavedProgress = Boolean(profile) || world.step > 0 || xp > 0;
  const openPanel = (panel: OverlayMode) => {
    soundEngine.ensureStarted(); soundEngine.playUiClick(); setOverlay(panel);
  };
  const handleNewAdventure = () => {
    soundEngine.ensureStarted(); soundEngine.playUiClick();
    if (hasSavedProgress && !window.confirm('Start a fresh adventure? Your current local progress will be reset.')) return;
    if (hasSavedProgress) resetAllLocal();
    setOverlay('profile');
  };
  const menuItems: Array<{ label: string; icon: React.ReactNode; onClick: () => void }> = [
    { label: 'Realm Atlas', icon: <MapIcon size={19} />, onClick: () => openPanel('atlas') },
    { label: 'Fitness Profile', icon: <User size={19} />, onClick: () => openPanel('profile') },
    { label: 'Research Library', icon: <BookOpen size={19} />, onClick: () => openPanel('research') },
    { label: 'Inventory', icon: <Backpack size={19} />, onClick: () => openPanel('inventory') },
    { label: 'Achievements', icon: <Award size={19} />, onClick: () => openPanel('achievements') },
    { label: 'Settings', icon: <Settings size={19} />, onClick: () => openPanel('settings') },
    { label: 'How to Play', icon: <HelpCircle size={19} />, onClick: () => openPanel('howto') },
  ];
  return (
    <aside className="main-menu-shell" aria-label="RepRealm game landing">
      <div className="landing-atmosphere" aria-hidden="true"><span /><span /><span /></div>
      <div className="landing-layout">
        <header className="landing-topbar">
          <div className="menu-brand">
            <svg className="menu-crest" viewBox="0 0 64 64" fill="none" aria-hidden="true">
              <path d="M32 4 L54 32 L32 60 L10 32 Z" fill="rgba(98,255,212,.24)" stroke="#ffe2a0" strokeWidth="2.4" />
              <path d="M32 15 L43 32 L32 49 L21 32 Z" fill="none" stroke="#72ffe2" strokeWidth="1.5" />
              <circle cx="32" cy="32" r="5" fill="#fff1bf" />
            </svg>
            <div><h1 className="menu-title">RepRealm</h1><p className="menu-subtitle">THE FLOATING KINGDOMS</p></div>
          </div>
          {hasSavedProgress && <div className="landing-save-pill"><span className="landing-live-dot" /> {currentRealm.realm} · Level {level}</div>}
        </header>

        <main className="landing-hero">
          <h2>Restore the floating kingdoms</h2>
          <p className="landing-lede">Your exercises restore the kingdom. NOVA guides you through each quest.</p>
          <label className="landing-language">
            Voice language
            <select value={language} onChange={event => setLanguage(event.target.value as LanguageCode)}>
              <option value="en-IN">English</option>
              <option value="hi-IN">हिन्दी</option>
              <option value="te-IN">తెలుగు</option>
              <option value="kn-IN">ಕನ್ನಡ</option>
            </select>
          </label>
          <div className="landing-actions">
            <button className="landing-primary" onClick={() => { soundEngine.ensureStarted(); soundEngine.playUiClick(); enterGameplay(); }}>
              <Play size={22} fill="currentColor"/> {hasSavedProgress ? 'CONTINUE YOUR QUEST' : 'ENTER THE KINGDOM'} <span>↗</span>
            </button>
            {hasSavedProgress && <button className="landing-secondary" onClick={handleNewAdventure}><Compass size={20}/> NEW ADVENTURE</button>}
          </div>
        </main>

        <aside className="landing-side">
          {hasSavedProgress && <div className="landing-realm-card">
            <span className="landing-card-kicker">CURRENT REALM</span>
            <strong>{currentRealm.realm}</strong>
            <div className="landing-xp-track"><i style={{ width: `${Math.max(8, Math.round(progress * 100))}%` }}/></div>
            <span className="landing-xp-meta">LEVEL {level} <b>{xp} XP</b></span>
            <span className="landing-restored">{world.step}/4 LANDMARKS RESTORED</span>
          </div>}
          <nav className="landing-nav" aria-label="Game options">
            {menuItems.map(item => <button key={item.label} onClick={item.onClick}>{item.icon}<span>{item.label}</span><b>↗</b></button>)}
          </nav>
        </aside>
      </div>
    </aside>
  );
}
