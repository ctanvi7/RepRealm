import React, { useEffect, useState } from 'react';
import { LOADING_TIPS } from '../game/data';
import { playerBus } from '../game/playerBus';
import { useGameStore } from '../state/gameStore';

export default function LoadingScreen() {
  const [progress, setProgress] = useState(12);
  const [tipIdx, setTipIdx] = useState(0);
  const [fading, setFading] = useState(false);
  const setScreen = useGameStore((s) => s.setScreen);

  useEffect(() => {
    const startedAt = performance.now();
    let transitionStarted = false;
    let transitionTimer: number | undefined;

    const tipTimer = window.setInterval(() => {
      setTipIdx((index) => (index + 1) % LOADING_TIPS.length);
    }, 2600);

    // Progress is intentionally cosmetic until the renderer reports readiness.
    // Never mark the scene ready just because a timeout elapsed: that can hide a
    // failed WebGL initialization behind a menu over an uninitialized world.
    const progressTimer = window.setInterval(() => {
      const elapsed = performance.now() - startedAt;
      const fontsReady = typeof document !== 'undefined' && document.fonts?.status === 'loaded';

      if (!playerBus.sceneReady) {
        const target = Math.min(88, 22 + (fontsReady ? 24 : 0) + elapsed * 0.04);
        setProgress((current) => Math.max(current, Math.min(88, Math.round(target))));
        return;
      }

      setProgress(100);
      if (!transitionStarted) {
        transitionStarted = true;
        setFading(true);
        transitionTimer = window.setTimeout(() => {
          setScreen('menu');
        }, 420);
      }
    }, 60);

    return () => {
      window.clearInterval(tipTimer);
      window.clearInterval(progressTimer);
      if (transitionTimer !== undefined) window.clearTimeout(transitionTimer);
    };
  }, [setScreen]);

  return (
    <div className={`loading-screen ${fading ? 'is-fading' : ''}`} role="status" aria-live="polite">
      <div className="loading-backdrop" />
      <div className="loading-center">
        {/* Original RepRealm Crest */}
        <div className="crest-wrap">
          <svg className="realm-crest" viewBox="0 0 120 120" fill="none" aria-hidden="true">
            <circle cx="60" cy="60" r="52" stroke="url(#goldRing)" strokeWidth="1.4" strokeDasharray="6 4" />
            <circle cx="60" cy="60" r="42" stroke="rgba(122,255,234,0.35)" strokeWidth="1" />
            <path d="M60 18 L82 60 L60 102 L38 60 Z" fill="url(#gemFill)" stroke="#f6d58e" strokeWidth="2" />
            <path d="M60 18 L60 102 M38 60 L82 60" stroke="rgba(255,248,220,0.45)" strokeWidth="1.1" />
            <circle cx="60" cy="60" r="8" fill="#ffffff" fillOpacity="0.85" />
            <defs>
              <linearGradient id="goldRing" x1="0" y1="0" x2="120" y2="120">
                <stop stopColor="#ffe49e" />
                <stop offset="1" stopColor="#62ffd4" />
              </linearGradient>
              <linearGradient id="gemFill" x1="38" y1="18" x2="82" y2="102">
                <stop stopColor="#7affea" stopOpacity="0.9" />
                <stop offset="0.55" stopColor="#2da8b8" stopOpacity="0.72" />
                <stop offset="1" stopColor="#f5c66c" stopOpacity="0.6" />
              </linearGradient>
            </defs>
          </svg>
        </div>

        <h1 className="loading-title">RepRealm</h1>
        <p className="loading-subtitle">THE FLOATING KINGDOMS</p>

        <div className="loading-bar-track" aria-label={`Loading progress ${progress}%`}>
          <div className="loading-bar-fill" style={{ width: `${progress}%` }} />
        </div>
        <div className="loading-meta">
          <span>{progress < 100 ? 'Awakening Dawn Atoll…' : 'Entering the sky'}</span>
          <span>{progress}%</span>
        </div>

        <p className="loading-tip">{LOADING_TIPS[tipIdx]}</p>
      </div>
    </div>
  );
}
