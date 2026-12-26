import React, { useEffect, useState } from 'react';
import { Clock, Flame, Gem, History, Sparkles, X, ArrowRight } from 'lucide-react';
import { getApiBase } from '../game/apiBase';
import { useGameStore } from '../state/gameStore';
import { soundEngine } from '../game/audio';

function ModalShell({
  eyebrow,
  title,
  onClose,
  children,
}: {
  eyebrow: string;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="overlay-backdrop" role="dialog" aria-modal="true" aria-label={title}>
      <div className="glass-modal" style={{ width: 'min(660px, 92vw)', maxHeight: '88dvh' }}>
        <div className="modal-header">
          <div>
            <span className="modal-eyebrow">{eyebrow}</span>
            <h2>{title}</h2>
          </div>
          <button className="icon-close" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <div className="modal-scroll">{children}</div>
      </div>
    </div>
  );
}

export default function DailyRestoration() {
  const {
    dailyQuest,
    dailyStreak,
    lastActiveDate,
    sessionHistory,
    xp,
    kingdom_restoration,
    language,
    sarvamAvailable,
    token,
    generateDailyQuest,
    completeDailyQuest,
    pushNovaMessage,
    showToast,
    setOverlay,
  } = useGameStore();

  const apiBase = getApiBase();
  const [today, setToday] = useState(new Date().toISOString().slice(0, 10));
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    if (!dailyQuest || dailyQuest.date !== today) {
      generateDailyQuest();
    }
  }, [generateDailyQuest, dailyQuest?.date, today]);

  const quest = dailyQuest;
  const isToday = quest?.date === today;
  const completed = quest?.completed || false;
  const claimed = quest?.claimed || false;

  const speakDaily = async () => {
    if (!quest || !isToday) return;
    if (!sarvamAvailable && !token) {
      showToast('Live Sarvam narration is not configured. Read the daily quest below.', 'info');
      return;
    }
    setSpeaking(true);
    soundEngine.setDucked(true);
    try {
      const endpoint = token ? `${apiBase}/voice/speak` : `${apiBase}/guest/voice/speak`;
      const headers: Record<string, string> = { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) };
      const text = `Today's restoration: ${quest.objective}. Aim for ${quest.targetReps} repetitions. This earns ${quest.xpEarned} XP and ${quest.restorationEarned} kingdom restoration.`;
      const res = await fetch(endpoint, { method: 'POST', headers, body: JSON.stringify({ text, language }) });
      if (!res.ok) throw new Error('Narration unavailable.');
      const data = await res.json();
      const audio = new Audio(`data:audio/wav;base64,${data.audio}`);
      audio.onended = () => { soundEngine.setDucked(false); setSpeaking(false); };
      await audio.play();
    } catch {
      soundEngine.setDucked(false);
      setSpeaking(false);
      showToast('Live Sarvam narration could not be reached. Written quest remains active.', 'warn');
    }
  };

  const handleStart = () => {
    soundEngine.playUiClick();
    if (quest && isToday && !completed) {
      pushNovaMessage({ role: 'nova', text: `Daily restoration begun: ${quest.objective}. Move at your own pace.`, language, action: 'start_mission', live: false });
      showToast(`Daily quest started: ${quest.objective}`, 'info');
    }
    setOverlay(null);
  };

  const handleClaim = () => {
    const result = completeDailyQuest();
    if (result.claimed) {
      showToast(result.message, 'reward');
      soundEngine.playQuestComplete();
      pushNovaMessage({ role: 'nova', text: result.message, language, action: 'get_campaign_progress', live: false });
    } else {
      showToast(result.message, 'info');
    }
  };

  const energyColor = quest?.energyType === 'earth' ? '#6ee7a8' : quest?.energyType === 'wind' ? '#67e8f9' : quest?.energyType === 'strength' ? '#fbbf24' : quest?.energyType === 'recovery' ? '#f9a8d4' : '#a78bfa';

  return (
    <ModalShell eyebrow="DAILY RESTORATION · A RETURN TO THE REALM" title="Today's Restoration Quest" onClose={() => setOverlay(null)}>
      <div className="daily-grid">
        {/* Today's Quest Card */}
        <div className="daily-quest-card">
          <div className="daily-quest-header">
            <div className={`daily-energy-pip`} style={{ background: energyColor }} />
            <span className="daily-energy-label">{quest?.energyType.charAt(0).toUpperCase() + quest?.energyType.slice(1)} Energy</span>
          </div>
          <h3 className="daily-quest-title">{quest?.objective || 'Generating today\'s restoration…'}</h3>
          <p className="daily-quest-desc">
            A {isToday ? 'fresh' : 'upcoming'} 3–5 minute restoration session seeded for today. Complete it to earn XP, kingdom restoration, and keep your streak alive.
          </p>
          <div className="daily-stats">
            <div className="daily-stat">
              <Gem size={14} />
              <span>{quest?.targetReps} reps</span>
            </div>
            <div className="daily-stat">
              <Clock size={14} />
              <span>3–5 min</span>
            </div>
            <div className="daily-stat">
              <Sparkles size={14} />
              <span>+{quest?.xpEarned} XP</span>
            </div>
            <div className="daily-stat">
              <Flame size={14} />
              <span>+{quest?.restorationEarned} Restoration</span>
            </div>
          </div>
          {quest && isToday && !completed && !claimed && (
            <div className="daily-actions">
              <button className="gold-btn is-lg" onClick={handleStart} disabled={speaking}>
                {speaking ? <span>NOVA narrating…</span> : <><ArrowRight size={15} /> Start Restoration</>}
              </button>
              <button className="ghost-btn" onClick={speakDaily} disabled={speaking || !sarvamAvailable && !token}>
                {speaking ? 'Speaking…' : <><Sparkles size={14} /> Hear from NOVA</>}
              </button>
            </div>
          )}
          {claimed && (
            <div className="daily-claimed">
              <Sparkles size={18} />
              <span>Today's restoration claimed — well traveled.</span>
            </div>
          )}
          {completed && !claimed && (
            <div className="daily-actions">
              <button className="gold-btn is-lg" onClick={handleClaim}>
                <Flame size={15} /> Claim Restoration Rewards
              </button>
            </div>
          )}
        </div>

        {/* Streak & Progress */}
        <div className="daily-streak-card">
          <div className="daily-streak-header">
            <Flame size={16} />
            <span>Restoration Streak</span>
          </div>
          <div className="daily-streak-number">{dailyStreak}</div>
          <div className="daily-streak-label">
            {dailyStreak === 1 ? '1 day' : `${dailyStreak} days`} of consistent return.
            {lastActiveDate && lastActiveDate !== today ? 'Return tomorrow to keep your streak.' : ''}
          </div>
          <div className="daily-divider" />
          <div className="daily-progress">
            <span>Kingdom Restoration</span>
            <span>{kingdom_restoration}%</span>
            <div className="daily-progress-track">
              <div className="daily-progress-fill" style={{ width: `${Math.min(100, kingdom_restoration)}%` }} />
            </div>
          </div>
          <div className="daily-progress">
            <span>Explorer XP</span>
            <span>{xp}</span>
          </div>
        </div>

        {/* Session History */}
        <div className="daily-history-card">
          <div className="daily-history-header">
            <History size={16} />
            <span>Recent Sessions</span>
          </div>
          {sessionHistory.length === 0 ? (
            <p className="daily-empty">No restoration sessions yet. Complete today's quest to begin your history.</p>
          ) : (
            <ul className="daily-history-list">
              {sessionHistory.slice().reverse().slice(0, 8).map((s, i) => (
                <li key={i} className="daily-history-item">
                  <span className="daily-history-date">{s.date}</span>
                  <span className="daily-history-title">{s.missionId}</span>
                  <span className="daily-history-stats">
                    {s.minutes} min · +{s.xpEarned} XP · +{s.restorationEarned} restoration
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </ModalShell>
  );
}
