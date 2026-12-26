import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  Check,
  Crown,
  ExternalLink,
  Gem,
  Lock,
  Play,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { fresh } from '../campaign.mjs';
import Checkpoint from '../Checkpoint';
import Guide from '../Guide';
import {
  ACHIEVEMENTS,
  CHAPTER_ATLAS,
  ENERGY_META,
  EXERCISE_ENERGY_TABLE,
  ITEMS,
  RESEARCH_ACTIVITIES,
  getSourceById,
  levelFromXp,
} from '../game/data';
import { LanguageCode, useGameStore } from '../state/gameStore';

function ModalShell({
  eyebrow,
  title,
  onClose,
  wide = false,
  children,
}: {
  eyebrow: string;
  title: string;
  onClose: () => void;
  wide?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="overlay-backdrop" role="dialog" aria-modal="true" aria-label={title}>
      <div className={`glass-modal ${wide ? 'is-wide' : ''}`}>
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

/** Interactive Floating Kingdoms Realm Atlas */
export function RealmAtlasOverlay() {
  const { world, preview, setPreview, setOverlay, enterGameplay, setWorld } = useGameStore();
  const [selected, setSelected] = useState(CHAPTER_ATLAS[world.chapter] || CHAPTER_ATLAS[0]);

  return (
    <ModalShell eyebrow="World Map · Floating Kingdoms" title="Realm Atlas" onClose={() => setOverlay(null)} wide>
      <div className="atlas-map-canvas">
        <svg viewBox="0 0 100 100" className="atlas-routes" preserveAspectRatio="none">
          {CHAPTER_ATLAS.slice(0, -1).map((c, i) => {
            const next = CHAPTER_ATLAS[i + 1];
            const unlocked = i < world.chapter || world.phase === 'complete';
            return (
              <line
                key={c.index}
                x1={c.position[0]}
                y1={c.position[1]}
                x2={next.position[0]}
                y2={next.position[1]}
                stroke={unlocked ? 'rgba(246,213,142,0.85)' : 'rgba(180,220,235,0.28)'}
                strokeWidth="0.8"
                strokeDasharray={unlocked ? '' : '2 1.8'}
              />
            );
          })}
        </svg>
        {CHAPTER_ATLAS.map((c) => {
          const isCurrent = c.index === world.chapter;
          const isPlayable = c.status === 'playable';
          const isDone = world.history.includes(c.index);
          return (
            <button
              key={c.index}
              className={`atlas-node ${selected.index === c.index ? 'is-selected' : ''} ${isPlayable ? 'is-playable' : 'is-planned'}`}
              style={{ left: `${c.position[0]}%`, top: `${c.position[1]}%` }}
              onClick={() => setSelected(c)}
            >
              <span className="atlas-orb" style={{ boxShadow: `0 0 22px ${c.color}`, borderColor: c.color }}>
                {isDone ? <Check size={14} /> : isPlayable ? <Sparkles size={14} /> : <Lock size={12} />}
              </span>
              <span className="atlas-node-label">{c.realm}</span>
              {isCurrent && <span className="atlas-here-tag">YOU</span>}
            </button>
          );
        })}
      </div>

      <div className="atlas-detail-card">
        <div>
          <span className="modal-eyebrow" style={{ color: selected.color }}>
            {selected.chapterLabel} · {selected.milestone}
          </span>
          <h3>{selected.realm} — {selected.title}</h3>
          <p>{selected.summary}</p>
          <div className="atlas-pills">
            <span className="verify-badge">
              {selected.status === 'playable' ? 'Fully Playable' : 'Planned Roadmap · Demo Preview Only'}
            </span>
            <span className="verify-badge">Relic: {selected.artifact}</span>
          </div>
        </div>
        <div className="atlas-actions">
          {selected.status === 'playable' ? (
            <button
              className="gold-btn"
              onClick={() => {
                setPreview(null);
                enterGameplay();
              }}
            >
              <Play size={14} /> {preview ? 'Return to Dawn Atoll' : 'Enter Dawn Atoll'}
            </button>
          ) : (
            <button
              className="ghost-btn"
              onClick={() => {
                setPreview({ ...(fresh() as typeof world), chapter: selected.index });
                enterGameplay();
              }}
            >
              Inspect Demo Preview
            </button>
          )}
          {preview && (
            <button
              className="ghost-btn"
              onClick={() => {
                setPreview(null);
                setWorld(world);
              }}
            >
              Exit Preview
            </button>
          )}
        </div>
      </div>
    </ModalShell>
  );
}

/** Fitness Profile & New Adventure Creator */
export function ProfileOverlay() {
  const { profile, xp, activeDates, setProfile, setOverlay, enterGameplay } = useGameStore();
  const { level } = levelFromXp(xp);
  const [name, setName] = useState(profile?.name || 'Skylark');
  const [color, setColor] = useState(profile?.color || '#e5a95e');
  const [age, setAge] = useState(profile?.age || '18–34');
  const [experience, setExperience] = useState(profile?.experience || 'New to movement games');
  const [position, setPosition] = useState(profile?.position || 'Either');
  const [space, setSpace] = useState(profile?.space || 'Open space');
  const [equipment, setEquipment] = useState(profile?.equipment || 'None');
  const [duration, setDuration] = useState(profile?.duration || '5 minutes');
  const [goals, setGoals] = useState(profile?.goals || 'Build gentle daily consistency');
  const [access, setAccess] = useState(profile?.access || '');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setProfile({ name: name.trim() || 'Skylark', color, age, experience, position, space, equipment, duration, goals, access, adult: true });
    enterGameplay();
  };

  return (
    <ModalShell eyebrow={`Explorer Level ${level} · ${activeDates.length} Active Day(s)`} title="Fitness Profile" onClose={() => setOverlay(null)}>
      <p className="modal-intro">
        Optional personalization stays safely on your device. No sensitive personal information is required to explore Dawn Atoll.
      </p>
      <form className="rpg-form" onSubmit={handleSave}>
        <div className="form-grid">
          <label>Explorer Name
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={32} required />
          </label>
          <label>Cloak Colour
            <input type="color" value={color} onChange={(e) => setColor(e.target.value)} />
          </label>
          <label>Age Range
            <select value={age} onChange={(e) => setAge(e.target.value)}>
              {['18–34', '35–64', '65+'].map((v) => <option key={v}>{v}</option>)}
            </select>
          </label>
          <label>Experience Level
            <select value={experience} onChange={(e) => setExperience(e.target.value)}>
              {['New to movement games', 'Occasional player', 'Experienced'].map((v) => <option key={v}>{v}</option>)}
            </select>
          </label>
          <label>Preferred Position
            <select value={position} onChange={(e) => setPosition(e.target.value)}>
              {['Either', 'Standing', 'Seated'].map((v) => <option key={v}>{v}</option>)}
            </select>
          </label>
          <label>Available Space
            <select value={space} onChange={(e) => setSpace(e.target.value)}>
              {['Open space', 'At a desk'].map((v) => <option key={v}>{v}</option>)}
            </select>
          </label>
          <label>Equipment
            <select value={equipment} onChange={(e) => setEquipment(e.target.value)}>
              {['None', 'Chair', 'Resistance band'].map((v) => <option key={v}>{v}</option>)}
            </select>
          </label>
          <label>Session Pace
            <select value={duration} onChange={(e) => setDuration(e.target.value)}>
              {['5 minutes', '10 minutes', 'At my own pace'].map((v) => <option key={v}>{v}</option>)}
            </select>
          </label>
        </div>
        <label>Fitness Goals
          <input value={goals} onChange={(e) => setGoals(e.target.value)} maxLength={120} />
        </label>
        <label>Accessibility Preferences or Limitations (optional, local only)
          <input value={access} onChange={(e) => setAccess(e.target.value)} placeholder="e.g., seated options preferred, avoid overhead reach" maxLength={180} />
        </label>
        <div className="modal-footer-actions">
          <button type="button" className="ghost-btn" onClick={() => profile ? setOverlay(null) : enterGameplay(true)}>{profile ? 'Cancel' : 'Skip profile'}</button>
          <button type="submit" className="gold-btn">Save &amp; Enter Dawn Atoll</button>
        </div>
      </form>
    </ModalShell>
  );
}

/** Ancient Research Library with all 32 curated activities & 29 verified sources */
export function ResearchOverlay() {
  const { setOverlay, token, setInputMode, showToast } = useGameStore();
  const [query, setQuery] = useState('');

  const filtered = RESEARCH_ACTIVITIES.filter((a) =>
    `${a.name} ${a.movement_category} ${a.mode}`.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <ModalShell eyebrow="ATHENA Archive · Curated & Referenced" title="Ancient Research Library" onClose={() => setOverlay(null)} wide>
      <p className="modal-intro">
        Not a medical diagnostic tool. Recommendations draw from curated WHO, CDC, and peer-reviewed sources (29 references).
        Stop any movement immediately if you feel pain, dizziness, or discomfort.
      </p>

      {/* Exercise-to-Game Energy Mapping Table */}
      <div className="energy-table-wrap">
        <h4>Exercise-to-Kingdom Energy Codex</h4>
        <div className="energy-codex-grid">
          {EXERCISE_ENERGY_TABLE.map((row) => {
            const m = ENERGY_META[row.element];
            return (
              <div key={row.activity} className="codex-card" style={{ borderColor: `${m.color}44` }}>
                <span className="codex-element" style={{ color: m.color }}>{m.label}</span>
                <strong>{row.activity}</strong>
                <small>{row.effect}</small>
              </div>
            );
          })}
        </div>
      </div>

      {/* Existing ATHENA Guide integration preserved */}
      <div className="athena-box">
        <Guide
          token={token}
          onSelect={(v: string) => {
            if (v === 'rest') {
              showToast('Take a calm rest day and explore the archive at your own pace.', 'info');
              return;
            }
            if (v === 'keyboard' || v === 'camera') setInputMode(v);
            setOverlay(null);
          }}
        />
      </div>

      <div className="search-bar-wrap">
        <Search size={15} />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search 32 curated activities (e.g., march, seated, stretch, squat)…"
        />
      </div>

      <div className="library-list">
        {filtered.map((a) => (
          <details key={a.activity_id} className="library-item">
            <summary>
              <span className="lib-name">{a.name}</span>
              <span className="lib-meta">{a.movement_category} · {a.mode}</span>
            </summary>
            <p>{a.description}</p>
            <p><strong>Accessibility:</strong> {a.accessibility_considerations}</p>
            <p><strong>Game Role:</strong> {a.suggested_game_interaction}</p>
            <p className="lib-safety"><strong>Safety:</strong> {a.limitations_and_red_flags}</p>
            <div className="source-chips">
              {a.source_ids.map((id) => {
                const s = getSourceById(id);
                return s ? (
                  <a key={id} href={s.url} target="_blank" rel="noreferrer" className="source-chip">
                    <ExternalLink size={11} /> {id} · {s.short_citation}
                  </a>
                ) : null;
              })}
            </div>
          </details>
        ))}
      </div>
    </ModalShell>
  );
}

/** Inventory / Reliquary + Server Checkpoint Backup */
export function InventoryOverlay() {
  const { world, extraItems, collectedShards, energy, token, setWorld, setOverlay } = useGameStore();
  const ownedKeys = [...new Set([...world.inventory, ...extraItems])];

  return (
    <ModalShell eyebrow={`Reliquary · ${world.inventory.length}/5 Kingdom Relics`} title="Inventory & Treasures" onClose={() => setOverlay(null)}>
      <div className="energy-summary-strip">
        {(Object.keys(ENERGY_META) as Array<keyof typeof ENERGY_META>).map((k) => (
          <div key={k} className="energy-summary-chip">
            <span style={{ color: ENERGY_META[k].color }}>{ENERGY_META[k].label}</span>
            <strong>{energy[k]}</strong>
          </div>
        ))}
      </div>

      <div className="inventory-grid">
        {ownedKeys.length === 0 ? (
          <p className="modal-intro">Your pack holds only a compass. Awaken Dawn Atoll and cross the eastern bridge to claim the Sky Crystal!</p>
        ) : (
          ownedKeys.map((key) => {
            const item = ITEMS[key];
            if (!item) return null;
            return (
              <div key={key} className="item-card" style={{ borderColor: `${item.color}55` }}>
                <div className="item-gem" style={{ background: `${item.color}26`, color: item.color }}>
                  <Gem size={18} />
                </div>
                <div>
                  <span className="item-rarity" style={{ color: item.color }}>{item.rarity}</span>
                  <strong>{item.name}</strong>
                  <p>{item.description}</p>
                  <small>{item.use}</small>
                </div>
              </div>
            );
          })
        )}
      </div>

      <p className="modal-intro">Sky Wind Shards discovered on overlook islets: <strong>{collectedShards.length}/3</strong></p>

      <div className="checkpoint-box">
        <Checkpoint token={token} world={world} restore={(w: typeof world) => setWorld(w)} />
      </div>
    </ModalShell>
  );
}

/** Achievements Overlay */
export function AchievementsOverlay() {
  const { achievements, setOverlay } = useGameStore();
  return (
    <ModalShell eyebrow={`${achievements.length}/${ACHIEVEMENTS.length} Unlocked`} title="Achievements" onClose={() => setOverlay(null)}>
      <div className="achievement-grid">
        {ACHIEVEMENTS.map((a) => {
          const unlocked = achievements.includes(a.id);
          return (
            <div key={a.id} className={`ach-card ${unlocked ? 'is-unlocked' : 'is-locked'}`}>
              <div className="ach-icon">
                {unlocked ? <Award size={20} /> : <Lock size={16} />}
              </div>
              <div>
                <strong>{a.title}</strong>
                <p>{a.description}</p>
                <small>{unlocked ? 'Unlocked' : 'Locked'}</small>
              </div>
            </div>
          );
        })}
      </div>
    </ModalShell>
  );
}

/** Graphics, Audio, Language & System Settings */
export function SettingsOverlay() {
  const {
    introSeen,
    graphics,
    audio,
    language,
    token,
    applyGraphicsPreset,
    setGraphics,
    setAudio,
    setLanguage,
    setToken,
    resetAllLocal,
    setOverlay,
  } = useGameStore();

  return (
    <ModalShell eyebrow="Performance · Audio · Language" title="Settings" onClose={() => setOverlay(null)}>
      {introSeen && <button className="ghost-btn" onClick={() => setOverlay('intro')}>Replay story</button>}
      <div className="settings-section">
        <h4>Graphics Preset</h4>
        <div className="preset-row">
          {(['low', 'medium', 'high'] as const).map((p) => (
            <button
              key={p}
              className={`preset-btn ${graphics.preset === p ? 'is-active' : ''}`}
              onClick={() => applyGraphicsPreset(p)}
            >
              {p.toUpperCase()}
            </button>
          ))}
        </div>
        <div className="toggle-grid">
          <label><input type="checkbox" checked={graphics.shadows} onChange={(e) => setGraphics({ shadows: e.target.checked })} /> Dynamic Shadows</label>
          <label><input type="checkbox" checked={graphics.particles} onChange={(e) => setGraphics({ particles: e.target.checked })} /> Sky Particles</label>
          <label><input type="checkbox" checked={graphics.vegetation} onChange={(e) => setGraphics({ vegetation: e.target.checked })} /> Grass &amp; Flora</label>
          <label><input type="checkbox" checked={graphics.reducedMotion} onChange={(e) => setGraphics({ reducedMotion: e.target.checked })} /> Reduced Motion</label>
        </div>
        <label className="slider-row">
          <span>Camera Sensitivity ({graphics.sensitivity.toFixed(1)}x)</span>
          <input type="range" min="0.4" max="2.0" step="0.1" value={graphics.sensitivity} onChange={(e) => setGraphics({ sensitivity: Number(e.target.value) })} />
        </label>
        <button className="ghost-btn" onClick={() => document.documentElement.requestFullscreen?.().catch(() => {})}>
          Toggle Fullscreen
        </button>
      </div>

      <div className="settings-section">
        <h4>Audio Volumes</h4>
        <label className="slider-row"><span>Music</span><input type="range" min="0" max="1" step="0.05" value={audio.music} onChange={(e) => setAudio({ music: Number(e.target.value) })} /></label>
        <label className="slider-row"><span>Sound Effects</span><input type="range" min="0" max="1" step="0.05" value={audio.sfx} onChange={(e) => setAudio({ sfx: Number(e.target.value) })} /></label>
        <label className="slider-row"><span>Wind &amp; Ambience</span><input type="range" min="0" max="1" step="0.05" value={audio.ambience} onChange={(e) => setAudio({ ambience: Number(e.target.value) })} /></label>
        <label className="slider-row"><span>NOVA Voice</span><input type="range" min="0" max="1" step="0.05" value={audio.voice} onChange={(e) => setAudio({ voice: Number(e.target.value) })} /></label>
      </div>

      <div className="settings-section">
        <h4>Language &amp; Optional Server Token</h4>
        <label className="slider-row">
          <span>NOVA Language</span>
          <select value={language} onChange={(e) => setLanguage(e.target.value as LanguageCode)} className="glass-select">
            <option value="en-IN">English (IN)</option>
            <option value="hi-IN">हिन्दी (Hindi)</option>
            <option value="te-IN">తెలుగు (Telugu)</option>
            <option value="kn-IN">ಕನ್ನಡ (Kannada)</option>
          </select>
        </label>
        <label className="slider-row">
          <span>Optional Admin/Access Token (session only)</span>
          <input type="password" autoComplete="off" value={token} onChange={(e) => setToken(e.target.value)} placeholder="Leave blank for public guest play" />
        </label>
      </div>

      <div className="modal-footer-actions">
        <button
          className="danger-btn"
          onClick={() => {
            if (window.confirm('Erase all local adventure progress on this device?')) resetAllLocal();
          }}
        >
          <Trash2 size={14} /> Reset Local Adventure
        </button>
        <button className="gold-btn" onClick={() => setOverlay(null)}>Done</button>
      </div>
    </ModalShell>
  );
}

/** How to Play Guide */
export function HowToPlayOverlay() {
  const { setOverlay, enterGameplay } = useGameStore();
  return (
    <ModalShell eyebrow="Controls & Adventure Guide" title="How to Play" onClose={() => setOverlay(null)}>
      <div className="howto-grid">
        <div className="howto-card">
          <h4>Exploration Controls</h4>
          <ul>
            <li><strong>WASD / Arrow Keys:</strong> Walk &amp; explore (hold <strong>Shift</strong> to run)</li>
            <li><strong>Mouse Drag:</strong> Orbit camera around your explorer</li>
            <li><strong>Scroll Wheel:</strong> Zoom in / out</li>
            <li><strong>Space:</strong> Jump (or interact when near a shrine)</li>
            <li><strong>E:</strong> Interact with Beacon, Bridge, or Crystal Shrine</li>
            <li><strong>Esc:</strong> Open Main Menu</li>
          </ul>
        </div>
        <div className="howto-card">
          <h4>Restore Dawn Atoll</h4>
          <ol>
            <li>Awaken the <strong>Dormant Beacon</strong> with gentle marching.</li>
            <li>Rebuild the <strong>Shattered Causeway</strong> using Earth Energy.</li>
            <li>Cross the bridge and attune the <strong>Sky Crystal</strong>.</li>
            <li>Return to the Beacon and transform the entire realm!</li>
          </ol>
        </div>
      </div>
      <p className="modal-intro">
        <strong>Accessibility first:</strong> Every exercise mission includes a seated / gentle alternative and full rest intervals.
        You never lose progress for taking a rest day.
      </p>
      <div className="modal-footer-actions">
        <button className="gold-btn" onClick={() => enterGameplay()}><Play size={14} /> Start Exploring</button>
      </div>
    </ModalShell>
  );
}

/** Restoration Celebration Modal */
export function CelebrationOverlay() {
  const { celebrationData, setOverlay } = useGameStore();
  if (!celebrationData) return null;
  return (
    <div className="overlay-backdrop" role="dialog" aria-modal="true" aria-label={celebrationData.title}>
      <div className="glass-modal celebration-modal">
        <div className="celebration-crown"><Crown size={36} /></div>
        <span className="modal-eyebrow">CHAPTER I COMPLETE</span>
        <h2>{celebrationData.title}</h2>
        <p>{celebrationData.subtitle}</p>
        <div className="reward-pills">
          {celebrationData.rewards.map((r) => (
            <span key={r} className="reward-pill"><Sparkles size={13} /> {r}</span>
          ))}
        </div>
        <div className="modal-footer-actions is-center">
          <button className="ghost-btn" onClick={() => setOverlay('atlas')}>
            <BookOpen size={15} /> Open Realm Atlas
          </button>
          <button className="gold-btn is-lg" onClick={() => setOverlay(null)}>
            Admire Dawn Atoll
          </button>
        </div>
      </div>
    </div>
  );
}
