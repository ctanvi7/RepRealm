import { create } from 'zustand';
import { advance, chapters, fresh } from '../campaign.mjs';
import { AudioVolumes, soundEngine } from '../game/audio';
import { DAWN_ATOLL_MISSIONS, EnergyType, levelFromXp } from '../game/data';
import { getApiBase } from '../game/apiBase';
import { playerBus, triggerCameraCue } from '../game/playerBus';

export const WORLD_KEY = 'reprealm.world.v1';
export const RPG_KEY = 'reprealm.rpg.v2';
export const GRAPHICS_KEY = 'reprealm.graphics.v2';

export type ScreenMode = 'loading' | 'menu' | 'playing' | 'paused';
export type OverlayMode =
  | null
  | 'atlas'
  | 'profile'
  | 'research'
  | 'nova'
  | 'inventory'
  | 'achievements'
  | 'settings'
  | 'howto'
  | 'workout'
  | 'mission'
  | 'welcome'
  | 'intro'
  | 'celebration'
  | 'dailyRestoration';

export type LanguageCode = 'en-IN' | 'hi-IN' | 'te-IN' | 'kn-IN';

export interface ProfileState {
  name: string;
  color: string;
  age: string;
  experience: string;
  position: string;
  space: string;
  equipment: string;
  duration: string;
  goals?: string;
  gender?: string;
  access?: string;
  adult: boolean;
}

export interface WorldState {
  chapter: number;
  step: number;
  phase: 'ready' | 'playing' | 'paused' | 'complete';
  inventory: string[];
  history: number[];
  variation?: { chapter: number; sky: string; companion: string; route: string };
}

export interface GraphicsSettings {
  preset: 'low' | 'medium' | 'high';
  shadows: boolean;
  particles: boolean;
  vegetation: boolean;
  dpr: number;
  sensitivity: number;
  reducedMotion: boolean;
}

export interface NovaMessage {
  id: string;
  role: 'nova' | 'player' | 'system';
  text: string;
  language?: LanguageCode;
  action?: string;
  live?: boolean;
  ts: number;
}

export interface CompletedRecord {
  missionId: string;
  title: string;
  energyType: EnergyType;
  energyEarned: number;
  xpEarned: number;
  method: string;
  alternativeUsed: boolean;
  ts: number;
}

export interface GameState {
  profile: ProfileState | null;
  world: WorldState;
  preview: WorldState | null;

  screen: ScreenMode;
  overlay: OverlayMode;
  activeMissionStep: number | null;
  language: LanguageCode;
  token: string;
  inputMode: 'keyboard' | 'camera';

  // RPG progression
  xp: number;
  energy: Record<EnergyType, number>;
  completedMissionIds: string[];
  completedLog: CompletedRecord[];
  achievements: string[];
  collectedShards: string[];
  extraItems: string[];
  activeDates: string[];

  // V3 Vitalis & kingdom restoration progression
  vitalis: number;
  kingdomRestoration: number; // 0..100
  unlockedRegions: string[];
  introSeen: boolean;

  // Daily Restoration (V6): repeatable 3-5 minute adventure for retention
  dailyQuest: {
    date: string;
    objective: string;
    energyType: EnergyType;
    targetReps: number;
    restorationEarned: number;
    xpEarned: number;
    completed: boolean;
    claimed: boolean;
  } | null;
  dailyStreak: number;
  lastActiveDate: string | null;
  sessionHistory: Array<{ date: string; missionId: string; minutes: number; xpEarned: number; restorationEarned: number }>;

  // Autonomous mission director
  missionPhase: 'idle' | 'introducing' | 'active' | 'recovering' | 'paused' | 'deferred' | 'complete';
  missionIntroTimer: number | null;
  deferUntil: number;
  manuallyStartedMission: boolean;

  // System settings
  graphics: GraphicsSettings;
  audio: AudioVolumes;

  // Companion & UI
  novaMessages: NovaMessage[];
  sarvamAvailable: boolean | null;
  toast: { text: string; kind?: 'info' | 'reward' | 'warn'; id: number } | null;
  celebrationData: {
    title: string;
    subtitle: string;
    rewards: string[];
    xp: number;
  } | null;

  // Actions
  setScreen: (screen: ScreenMode) => void;
  setOverlay: (overlay: OverlayMode) => void;
  setProfile: (profile: ProfileState) => void;
  setLanguage: (lang: LanguageCode) => void;
  setToken: (token: string) => void;
  setInputMode: (mode: 'keyboard' | 'camera') => void;
  setPreview: (preview: WorldState | null) => void;
  setWorld: (world: WorldState) => void;
  setGraphics: (patch: Partial<GraphicsSettings>) => void;
  applyGraphicsPreset: (preset: 'low' | 'medium' | 'high') => void;
  setAudio: (patch: Partial<AudioVolumes>) => void;
  setSarvamAvailable: (avail: boolean) => void;
  pushNovaMessage: (msg: Omit<NovaMessage, 'id' | 'ts'>) => void;
  showToast: (text: string, kind?: 'info' | 'reward' | 'warn') => void;
  unlockAchievement: (id: string) => void;
  collectShard: (shardId: string) => void;

  // V3 Vitalis & restoration
  addVitalis: (amount: number) => void;
  addKingdomRestoration: (amount: number) => void;
  unlockRegion: (region: string) => void;
  completeIntroCinematic: () => void;
  completeWelcome: () => void;

  // Daily Restoration (V6)
  generateDailyQuest: () => void;
  completeDailyQuest: () => { claimed: boolean; message: string };

  // Autonomous mission director
  setMissionPhase: (phase: 'idle' | 'introducing' | 'active' | 'recovering' | 'paused' | 'deferred' | 'complete') => void;
  introduceMission: (step?: number) => void;
  beginMission: (step?: number) => void;
  deferMission: (seconds?: number) => void;
  declineMission: () => void;
  pauseMission: () => void;
  resumeMission: () => void;
  cancelMissionIntro: () => void;
  handleWorkoutComplete: (missionId: string) => void;

  // Core game loop
  enterGameplay: (skipProfile?: boolean) => void;
  openMainMenu: () => void;
  actWorld: (action: string) => string;
  startMissionWorkout: (step?: number) => void;
  completeMissionWorkout: (opts: {
    missionId: string;
    method: string;
    alternativeUsed: boolean;
  }) => { awarded: boolean; message: string };
  executeNovaTool: (decision: { tool: string; value?: string | null }) => string;
  resetAllLocal: () => void;
}

const DEFAULT_PROFILE: ProfileState = {
  name: 'Skylark',
  color: '#e5a95e',
  age: '18–34',
  experience: 'New to movement games',
  position: 'Either',
  space: 'Open space',
  equipment: 'None',
  duration: '5 minutes',
  goals: 'Daily movement & adventure',
  adult: true,
};

function defaultGraphics(): GraphicsSettings {
  const isMobile = typeof window !== 'undefined' && (window.innerWidth < 768 || navigator.maxTouchPoints > 1);
  const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  return {
    preset: isMobile ? 'low' : 'high',
    shadows: !isMobile,
    particles: true,
    vegetation: true,
    dpr: isMobile ? 1 : 1.5,
    sensitivity: 1.0,
    reducedMotion: !!reduced,
  };
}

function loadWorld(): { profile: ProfileState | null; world: WorldState } {
  try {
    const saved = JSON.parse(localStorage.getItem(WORLD_KEY) || 'null');
    const s = saved?.world;
    if (
      Number.isInteger(s?.chapter) &&
      chapters[s.chapter] &&
      Number.isInteger(s.step) &&
      s.step >= 0 &&
      s.step <= 4 &&
      ['ready', 'paused', 'playing', 'complete'].includes(s.phase) &&
      Array.isArray(s.inventory) &&
      Array.isArray(s.history)
    ) {
      return {
        profile: saved?.profile?.adult ? saved.profile : null,
        world: { ...s, phase: s.phase === 'playing' ? 'paused' : s.phase },
      };
    }
  } catch {
    // Ignore corrupt local state
  }
  return { profile: null, world: fresh() as WorldState };
}

function loadRpg() {
  try {
    const saved = JSON.parse(localStorage.getItem(RPG_KEY) || 'null');
    if (saved && typeof saved === 'object') {
      return {
        xp: Number(saved.xp) || 0,
        energy: {
          earth: Number(saved.energy?.earth) || 0,
          wind: Number(saved.energy?.wind) || 0,
          strength: Number(saved.energy?.strength) || 0,
          recovery: Number(saved.energy?.recovery) || 0,
          stability: Number(saved.energy?.stability) || 0,
        },
        completedMissionIds: Array.isArray(saved.completedMissionIds) ? saved.completedMissionIds : [],
        completedLog: Array.isArray(saved.completedLog) ? saved.completedLog.slice(-40) : [],
        achievements: Array.isArray(saved.achievements) ? saved.achievements : [],
        collectedShards: Array.isArray(saved.collectedShards) ? saved.collectedShards : [],
        extraItems: Array.isArray(saved.extraItems) ? saved.extraItems : [],
        activeDates: Array.isArray(saved.activeDates) ? saved.activeDates : [],
        vitalis: Number(saved.vitalis) || 0,
        kingdomRestoration: Number(saved.kingdomRestoration) || 0,
        unlockedRegions: Array.isArray(saved.unlockedRegions) ? saved.unlockedRegions : [],
        introSeen: Boolean(saved.introSeen),
        dailyQuest: saved.dailyQuest && saved.dailyQuest.date === new Date().toISOString().slice(0, 10)
          ? saved.dailyQuest
          : null,
        dailyStreak: Number(saved.dailyStreak) || 0,
        lastActiveDate: saved.lastActiveDate || null,
        sessionHistory: Array.isArray(saved.sessionHistory) ? saved.sessionHistory.slice(-30) : [],
      };
    }
  } catch {
    // Ignore corrupt RPG save
  }
  return {
    xp: 0,
    energy: { earth: 0, wind: 0, strength: 0, recovery: 0, stability: 0 },
    completedMissionIds: [] as string[],
    completedLog: [] as CompletedRecord[],
    achievements: [] as string[],
    collectedShards: [] as string[],
    extraItems: [] as string[],
    activeDates: [] as string[],
    vitalis: 0,
    kingdomRestoration: 0,
    unlockedRegions: [] as string[],
    introSeen: false,
    dailyQuest: null,
    dailyStreak: 0,
    lastActiveDate: null,
    sessionHistory: [] as Array<{ date: string; missionId: string; minutes: number; xpEarned: number; restorationEarned: number }>,
  };
}

function loadGraphics(): GraphicsSettings {
  try {
    const saved = JSON.parse(localStorage.getItem(GRAPHICS_KEY) || 'null');
    if (saved && ['low', 'medium', 'high'].includes(saved.preset)) {
      return { ...defaultGraphics(), ...saved };
    }
  } catch {
    // Use defaults
  }
  return defaultGraphics();
}

function persistWorld(profile: ProfileState | null, world: WorldState) {
  try {
    localStorage.setItem(WORLD_KEY, JSON.stringify({ profile: profile || DEFAULT_PROFILE, world }));
  } catch {
    // Storage unavailable
  }
}

function persistRpg(state: GameState) {
  try {
    localStorage.setItem(
      RPG_KEY,
      JSON.stringify({
        xp: state.xp,
        energy: state.energy,
        completedMissionIds: state.completedMissionIds,
        completedLog: state.completedLog,
        achievements: state.achievements,
        collectedShards: state.collectedShards,
        extraItems: state.extraItems,
        activeDates: state.activeDates,
        vitalis: state.vitalis,
        kingdomRestoration: state.kingdomRestoration,
        unlockedRegions: state.unlockedRegions,
        introSeen: state.introSeen,
        dailyQuest: state.dailyQuest,
        dailyStreak: state.dailyStreak,
        lastActiveDate: state.lastActiveDate,
        sessionHistory: state.sessionHistory,
      }),
    );
  } catch {
    // Ignore
  }
}

const initialWorld = loadWorld();
const initialRpg = loadRpg();
let toastCounter = 0;

export const useGameStore = create<GameState>((set, get) => ({
  profile: initialWorld.profile,
  world: initialWorld.world,
  preview: null,

  screen: 'loading',
  overlay: null,
  activeMissionStep: null,
  language: (() => { try { const saved = localStorage.getItem('reprealm.language.v1'); return saved === 'hi-IN' || saved === 'te-IN' || saved === 'kn-IN' ? saved : 'en-IN'; } catch { return 'en-IN'; } })(),
  token: '',
  inputMode: 'camera',

  ...initialRpg,

  graphics: loadGraphics(),
  audio: { music: 0.35, sfx: 0.55, ambience: 0.28, voice: 0.85, muted: false },

  novaMessages: [
    {
      id: 'welcome-0',
      role: 'nova',
      text: 'Welcome to Dawn Atoll, traveler. The Ancient Beacon has gone dark, and the causeway lies shattered. Speak to me or follow the golden light whenever you are ready.',
      language: 'en-IN',
      ts: Date.now(),
    },
  ],
  sarvamAvailable: null,
  toast: null,
  celebrationData: null,

  missionPhase: 'idle',
  missionIntroTimer: null,
  deferUntil: 0,
  manuallyStartedMission: false,

  setScreen: (screen) => {
    playerBus.controlsEnabled = screen === 'playing' && get().overlay === null;
    set({ screen });
  },

  setOverlay: (overlay) => {
    const screen = get().screen;
    playerBus.controlsEnabled = screen === 'playing' && overlay === null;
    set({ overlay });
  },

  setProfile: (profile) => {
    persistWorld(profile, get().world);
    set({ profile });
  },

  setLanguage: (language) => {
    try { localStorage.setItem('reprealm.language.v1', language); } catch {}
    set({ language });
  },
  setToken: (token) => set({ token }),
  setInputMode: (inputMode) => set({ inputMode }),
  setPreview: (preview) => set({ preview }),

  setWorld: (world) => {
    persistWorld(get().profile, world);
    set({ world });
  },

  setGraphics: (patch) => {
    const graphics = { ...get().graphics, ...patch };
    try {
      localStorage.setItem(GRAPHICS_KEY, JSON.stringify(graphics));
    } catch {}
    set({ graphics });
  },

  applyGraphicsPreset: (preset) => {
    const presets: Record<'low' | 'medium' | 'high', Partial<GraphicsSettings>> = {
      low: { preset: 'low', shadows: false, particles: false, vegetation: false, dpr: 1 },
      medium: { preset: 'medium', shadows: true, particles: true, vegetation: true, dpr: 1.25 },
      high: { preset: 'high', shadows: true, particles: true, vegetation: true, dpr: 1.75 },
    };
    get().setGraphics(presets[preset]);
  },

  setAudio: (patch) => {
    const audio = { ...get().audio, ...patch };
    soundEngine.setVolumes(audio);
    set({ audio });
  },

  setSarvamAvailable: (sarvamAvailable) => set({ sarvamAvailable }),

  pushNovaMessage: (msg) => {
    const entry: NovaMessage = {
      ...msg,
      id: `n-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      ts: Date.now(),
    };
    set((s) => ({ novaMessages: [...s.novaMessages.slice(-29), entry] }));
  },

  showToast: (text, kind = 'info') => {
    const id = ++toastCounter;
    set({ toast: { text, kind, id } });
    window.setTimeout(() => {
      if (get().toast?.id === id) set({ toast: null });
    }, 3600);
  },

  unlockAchievement: (id) => {
    if (get().achievements.includes(id)) return;
    set((s) => {
      const next = { ...s, achievements: [...s.achievements, id] };
      persistRpg(next);
      return { achievements: next.achievements };
    });
  },

  collectShard: (shardId) => {
    if (get().collectedShards.includes(shardId)) return;
    soundEngine.playCrystalCollect();
    set((s) => {
      const nextXp = s.xp + 75;
      const nextShards = [...s.collectedShards, shardId];
      const nextItems = s.extraItems.includes('Wind Shard') ? s.extraItems : [...s.extraItems, 'Wind Shard'];
      const nextEnergy = { ...s.energy, wind: s.energy.wind + 25 };
      const nextAch = s.achievements.includes('shard-hunter') ? s.achievements : [...s.achievements, 'shard-hunter'];
      const updated = {
        ...s,
        xp: nextXp,
        collectedShards: nextShards,
        extraItems: nextItems,
        energy: nextEnergy,
        achievements: nextAch,
      };
      persistRpg(updated);
      return {
        xp: nextXp,
        collectedShards: nextShards,
        extraItems: nextItems,
        energy: nextEnergy,
        achievements: nextAch,
      };
    });
    playerBus.bonusShardsCollected = get().collectedShards.length;
    get().showToast('Sky Wind Shard collected! +25 Wind Energy · +75 XP', 'reward');
  },

  addVitalis: (amount) => {
    if (amount <= 0) return;
    set((s) => {
      const next = { ...s, vitalis: s.vitalis + amount };
      persistRpg(next);
      return { vitalis: next.vitalis };
    });
    get().showToast(`+${amount} Vitalis restored`, 'reward');
  },

  addKingdomRestoration: (amount) => {
    if (amount <= 0) return;
    set((s) => {
      const next = Math.min(100, s.kingdomRestoration + amount);
      const nextState = { ...s, kingdomRestoration: next };
      persistRpg(nextState);
      return { kingdomRestoration: next };
    });
  },

  unlockRegion: (region) => {
    if (get().unlockedRegions.includes(region)) return;
    set((s) => {
      const next = { ...s, unlockedRegions: [...s.unlockedRegions, region] };
      persistRpg(next);
      return { unlockedRegions: next.unlockedRegions };
    });
  },

  completeWelcome: () => {
    try { localStorage.setItem('reprealm.welcome.v1', '1'); } catch {}
    get().setOverlay('profile');
  },

  completeIntroCinematic: () => {
    if (get().introSeen) {
      get().setOverlay(null);
      return;
    }
    set({ introSeen: true, overlay: null, missionPhase: 'idle' });
    persistRpg(get());
    get().introduceMission(0);
  },

  // Daily Restoration (V6): a deterministic, repeatable 3-5 minute adventure
  // that changes each calendar day. Seeded by date so every player sees the
  // same quest all day, with a fresh quest tomorrow.
  generateDailyQuest: () => {
    const s = get();
    const today = new Date().toISOString().slice(0, 10);
    if (s.dailyQuest && s.dailyQuest.date === today && !s.dailyQuest.completed) return;

    // Deterministic seed from date so the quest is stable within a day.
    let seed = 0;
    for (let i = 0; i < today.length; i++) seed = (seed * 31 + today.charCodeAt(i)) | 0;
    const pick = (arr: any[]) => arr[Math.abs((seed = (seed * 1103515245 + 12345) | 0)) % arr.length];

    const mission = pick(DAWN_ATOLL_MISSIONS);
    const difficulty = s.profile?.experience?.includes('New') ? 0.8 : s.profile?.experience?.includes('Regular') ? 1 : 1.2;
    const targetReps = Math.max(3, Math.round(mission.targetValue * difficulty));
    const restorationEarned = Math.round(mission.restorationReward * 0.6);
    const xpEarned = Math.round(mission.xpReward * 0.5);

    set({
      dailyQuest: {
        date: today,
        objective: `Restore ${mission.regionUnlocked || 'the realm'} — ${mission.title}`,
        energyType: mission.energyType,
        targetReps,
        restorationEarned,
        xpEarned,
        completed: false,
        claimed: false,
      },
    });
    persistRpg(get());
  },

  completeDailyQuest: () => {
    const s = get();
    const today = new Date().toISOString().slice(0, 10);
    const q = s.dailyQuest;
    if (!q || q.date !== today || q.completed || q.claimed) {
      return { claimed: false, message: 'No active daily quest to claim.' };
    }
    // Streak: increment if last active was yesterday or today; otherwise restart.
    let nextStreak = 1;
    if (s.lastActiveDate) {
      const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
      nextStreak = s.lastActiveDate === yesterday || s.lastActiveDate === today ? s.dailyStreak + 1 : 1;
    }
    const nextHistory = [
      ...s.sessionHistory,
      { date: today, missionId: `daily-${today}`, minutes: 3, xpEarned: q.xpEarned, restorationEarned: q.restorationEarned },
    ];
    const next = {
      ...s,
      dailyQuest: { ...q, completed: true, claimed: true },
      dailyStreak: nextStreak,
      lastActiveDate: today,
      xp: s.xp + q.xpEarned,
      kingdomRestoration: Math.min(100, s.kingdomRestoration + q.restorationEarned),
      sessionHistory: nextHistory.slice(-30),
    };
    set(next);
    persistRpg(next);
    return {
      claimed: true,
      message: `Daily restoration claimed! +${q.xpEarned} XP, +${q.restorationEarned} kingdom restoration. Streak: ${nextStreak} day${nextStreak === 1 ? '' : 's'}.`,
    };
  },

  setMissionPhase: (phase) => set({ missionPhase: phase }),

  cancelMissionIntro: () => {
    const s = get();
    if (s.missionIntroTimer) {
      window.clearTimeout(s.missionIntroTimer);
      set({ missionIntroTimer: null });
    }
  },

  introduceMission: (stepOverride) => {
    const s = get();
    const step = typeof stepOverride === 'number' ? stepOverride : (s.preview || s.world).step;
    const mission = DAWN_ATOLL_MISSIONS[step];
    if (!mission) { set({ missionPhase: 'complete' }); return; }
    if (s.completedMissionIds.includes(mission.id)) return;
    if (Date.now() < s.deferUntil) return;
    s.cancelMissionIntro();
    // The waypoint is now the invitation: keep exploration live until the
    // player physically reaches it. The compact arrival prompt then asks consent.
    set({ missionPhase: 'introducing', manuallyStartedMission: false, overlay: 'mission' });
    playerBus.controlsEnabled = s.screen === 'playing';

  },

  beginMission: (stepOverride) => {
    const s = get();
    const step = typeof stepOverride === 'number' ? stepOverride : (s.preview || s.world).step;
    s.cancelMissionIntro();
    set({ missionPhase: 'active', manuallyStartedMission: true });
    s.startMissionWorkout(step);
  },

  deferMission: (seconds = 600) => {
    set({ missionPhase: 'deferred', deferUntil: Date.now() + seconds * 1000, manuallyStartedMission: false });
    get().setOverlay(null);
    get().showToast('Mission deferred. Return to the waypoint when ready.', 'info');
  },

  declineMission: () => {
    set({ missionPhase: 'idle', manuallyStartedMission: false });
    get().setOverlay(null);
    get().showToast('Mission set aside. It remains available at the waypoint.', 'info');
  },

  pauseMission: () => {
    const s = get();
    s.cancelMissionIntro();
    s.setOverlay(null);
    s.actWorld('pause');
    s.setScreen('paused');
    set({ missionPhase: 'paused' });
  },

  resumeMission: () => {
    const s = get();
    s.enterGameplay();
    set({ missionPhase: 'active' });
  },

  handleWorkoutComplete: (missionId) => {
    const s = get();
    const mission = DAWN_ATOLL_MISSIONS.find((m) => m.id === missionId);
    if (!mission) return;
    s.addVitalis(mission.vitalisReward);
    s.addKingdomRestoration(mission.restorationReward);
    s.unlockRegion(mission.regionUnlocked);
    s.cancelMissionIntro();
    // Progression is event-driven: the verified completion advances the
    // chapter and reveals the next waypoint immediately, without a fake delay.
    const nextStep = (get().preview || get().world).step;
    if (nextStep < 4) {
      get().introduceMission(nextStep);
    } else {
      set({ missionPhase: 'complete', overlay: null });
      get().showToast('Chapter I complete — Dawn Atoll shines bright.', 'reward');
    }
  },

  enterGameplay: (skipProfile = false) => {
    soundEngine.ensureStarted();
    soundEngine.playUiClick();
    const s = get();
    const active = s.preview || s.world;
    if (!s.profile && !s.preview && !skipProfile) {
      let welcomed = false;
      try { welcomed = localStorage.getItem('reprealm.welcome.v1') === '1'; } catch {}
      s.setOverlay(welcomed ? 'profile' : 'welcome');
      return;
    }
    if (!s.profile) {
      persistWorld(DEFAULT_PROFILE, s.world);
      set({ profile: DEFAULT_PROFILE });
    }
    if (active.phase === 'ready') {
      const started = advance(active, 'start') as WorldState;
      if (s.preview) set({ preview: started });
      else {
        persistWorld(get().profile, started);
        set({ world: started });
      }
    } else if (active.phase === 'paused') {
      const resumed = advance(active, 'resume') as WorldState;
      if (s.preview) set({ preview: resumed });
      else {
        persistWorld(get().profile, resumed);
        set({ world: resumed });
      }
    }
    playerBus.controlsEnabled = true;
    playerBus.anim = 'celebrate';
    playerBus.animTimer = 1.1;
    get().unlockAchievement('first-step');
    set({ screen: 'playing', overlay: null });
    get().showToast('Explore Dawn Atoll · WASD to move · Drag to orbit', 'info');

    // V3 Autonomous story introduction: new players see the Vitalis cinematic,
    // then the first mission is introduced automatically upon entering Dawn Atoll.
    if (!s.introSeen) {
      s.setOverlay('intro');
    } else if ((s.preview || s.world).step < 4 && s.missionPhase === 'idle') {
      window.setTimeout(() => {
        const cur = get();
        if (cur.screen === 'playing' && cur.missionPhase === 'idle' && cur.overlay === null) {
          cur.introduceMission((cur.preview || cur.world).step);
        }
      }, 2500);
    }
  },

  openMainMenu: () => {
    soundEngine.playUiClick();
    playerBus.controlsEnabled = false;
    set({ screen: 'menu', overlay: null });
  },

  actWorld: (action) => {
    const s = get();
    const target = s.preview || s.world;
    const next = advance(target, action) as WorldState;
    if (next === target) return `Action unavailable while ${target.phase}.`;
    if (s.preview) {
      set({ preview: next });
    } else {
      persistWorld(s.profile, next);
      set({ world: next });
    }
    return `${next.phase} · step ${next.step}/4`;
  },

  startMissionWorkout: (stepOverride) => {
    soundEngine.ensureStarted();
    soundEngine.playUiClick();
    const s = get();
    const active = s.preview || s.world;
    if (active.phase === 'ready') s.actWorld('start');
    if (active.phase === 'paused') s.actWorld('resume');
    const step = typeof stepOverride === 'number' ? stepOverride : active.step;
    if (step >= 4) {
      s.showToast('Dawn Atoll is already restored! Revisit your relics or open the Realm Atlas.', 'info');
      return;
    }
    // Manual mission start: cancel any pending auto-introduction and mark the director active.
    s.cancelMissionIntro();
    set({ missionPhase: 'active', manuallyStartedMission: true });
    playerBus.controlsEnabled = false;
    set({ activeMissionStep: step, overlay: 'workout' });
  },

  completeMissionWorkout: ({ missionId, method, alternativeUsed }) => {
    const s = get();
    const mission = DAWN_ATOLL_MISSIONS.find((m) => m.id === missionId);
    if (!mission) return { awarded: false, message: 'Unknown mission.' };

    const active = s.preview || s.world;
    const isPreview = Boolean(s.preview);

    // Ensure mission matches current progression step (prevents duplicate reward issuance)
    if (!isPreview && s.completedMissionIds.includes(missionId) && active.step > mission.step) {
      return { awarded: false, message: 'Reward already issued for this mission.' };
    }

    // Advance underlying campaign state
    const ensured = active.phase === 'playing' ? active : (advance(active, active.phase === 'ready' ? 'start' : 'resume') as WorldState);
    const nextWorld = advance(ensured, 'interact') as WorldState;

    if (isPreview) {
      set({ preview: nextWorld, overlay: null, activeMissionStep: null });
      playerBus.controlsEnabled = true;
      return { awarded: false, message: 'Preview mission completed (temporary judge mode).' };
    }

    const alreadyCompleted = s.completedMissionIds.includes(missionId);
    const today = new Date().toISOString().slice(0, 10);
    const prevLevel = levelFromXp(s.xp).level;

    const xpEarned = alreadyCompleted ? 0 : mission.xpReward;
    const energyEarned = alreadyCompleted ? 0 : mission.energyReward;
    const nextXp = s.xp + xpEarned;
    const nextLevel = levelFromXp(nextXp).level;
    const nextEnergy = {
      ...s.energy,
      [mission.energyType]: s.energy[mission.energyType] + energyEarned,
    };
    const nextCompleted = alreadyCompleted ? s.completedMissionIds : [...s.completedMissionIds, missionId];
    const nextLog = alreadyCompleted
      ? s.completedLog
      : [
          ...s.completedLog,
          {
            missionId,
            title: mission.title,
            energyType: mission.energyType,
            energyEarned,
            xpEarned,
            method,
            alternativeUsed,
            ts: Date.now(),
          },
        ];
    const nextDates = s.activeDates.includes(today) ? s.activeDates : [...s.activeDates, today];
    const nextItems = [...s.extraItems];
    if (mission.step === 1 && !nextItems.includes('Dawnstone')) nextItems.push('Dawnstone');
    if (mission.step === 3 && !nextItems.includes('Wayfarer Cloak')) nextItems.push('Wayfarer Cloak');

    const nextAch = [...s.achievements];
    const addAch = (id: string) => {
      if (!nextAch.includes(id)) nextAch.push(id);
    };
    addAch('mindful-mover');
    if (mission.step === 0) addAch('beacon-spark');
    if (mission.step === 1) addAch('bridge-builder');
    if (mission.step === 2) addAch('crystal-bearer');
    if (mission.step === 3) addAch('dawn-restored');

    persistWorld(s.profile, nextWorld);
    const nextState: Partial<GameState> = {
      world: nextWorld,
      xp: nextXp,
      energy: nextEnergy,
      completedMissionIds: nextCompleted,
      completedLog: nextLog,
      activeDates: nextDates,
      extraItems: nextItems,
      achievements: nextAch,
      activeMissionStep: null,
      overlay: mission.step === 3 ? 'celebration' : null,
      celebrationData:
        mission.step === 3
          ? {
              title: 'Dawn Atoll Restored!',
              subtitle: 'Sunlight floods the floating islands as the Ancient Beacon pierces the clouds.',
              rewards: ['Sky Crystal', 'Wayfarer’s Dawn Cloak', `+${energyEarned} Strength Energy`, `+${xpEarned} XP`],
              xp: xpEarned,
            }
          : null,
    };
    set(nextState);
    persistRpg(get());
    playerBus.controlsEnabled = mission.step !== 3;
    playerBus.anim = 'celebrate';
    playerBus.animTimer = 2.0;

    // Trigger dramatic world visual & audio feedback
    if (mission.step === 0) {
      soundEngine.playQuestComplete();
      triggerCameraCue([-4.0, 2.2, -1.6], [4.5, 2.6, 5.2], 2.8);
      get().showToast(`Beacon awakens! +${energyEarned} Wind Energy · +${xpEarned} XP`, 'reward');
    } else if (mission.step === 1) {
      soundEngine.playBridgeRestore();
      triggerCameraCue([1.2, 0.8, 0.0], [1.8, 4.4, 8.8], 3.8);
      get().showToast(`The shattered bridge rises! +${energyEarned} Earth Energy · +${xpEarned} XP`, 'reward');
    } else if (mission.step === 2) {
      soundEngine.playCrystalCollect();
      triggerCameraCue([6.8, 1.8, -0.4], [2.4, 2.2, 4.8], 3.0);
      get().showToast(`Sky Crystal claimed! +${energyEarned} Recovery Energy · +${xpEarned} XP`, 'reward');
    } else if (mission.step === 3) {
      soundEngine.playBeaconRestore();
      triggerCameraCue([-4.0, 3.0, -1.6], [9.5, 5.8, 12.5], 5.5);
    }

    if (nextLevel > prevLevel) {
      get().showToast(`Level Up! You reached Explorer Level ${nextLevel}`, 'reward');
    }

    // V3: award Vitalis energy, kingdom restoration, and unlock the mission region.
    // Then the autonomous director schedules the next mission after recovery.
    if (!alreadyCompleted) {
      s.handleWorkoutComplete(missionId);
    }

    return { awarded: !alreadyCompleted, message: mission.worldEffect };
  },

  executeNovaTool: (d) => {
    const s = get();
    const active = s.preview || s.world;
    const currentMission = DAWN_ATOLL_MISSIONS[active.step];
    s.unlockAchievement('nova-friend');
    switch (d.tool) {
      case 'start_mission':
        s.enterGameplay();
        s.startMissionWorkout(active.step);
        return `Starting ${currentMission?.title || 'your current mission'}.`;
      case 'pause_game':
        s.actWorld('pause');
        s.setScreen('paused');
        return 'Adventure paused. Rest as long as you need.';
      case 'resume_game':
        s.enterGameplay();
        return 'Resuming your journey on Dawn Atoll.';
      case 'stop_game':
        s.actWorld('stop');
        s.setOverlay(null);
        return 'Session stopped safely. Your progress is saved.';
      case 'get_current_objectives':
        return currentMission
          ? `${currentMission.title}: ${currentMission.subtitle}`
          : 'Dawn Atoll is restored! Explore the floating islands or open the Realm Atlas.';
      case 'request_hint':
        return currentMission
          ? `Follow the golden beacon marker on your compass to: ${currentMission.title}. Press E or Space when nearby.`
          : 'Check the northern stepping islets for glowing Sky Wind Shards.';
      case 'change_language':
        if (d.value && ['en-IN', 'hi-IN', 'te-IN', 'kn-IN'].includes(d.value)) {
          s.setLanguage(d.value as LanguageCode);
          return `Language switched to ${d.value}.`;
        }
        return 'Supported languages: English (en-IN), Hindi (hi-IN), Telugu (te-IN), Kannada (kn-IN).';
      case 'change_control_mode':
        if (d.value === 'keyboard' || d.value === 'camera') {
          s.setInputMode(d.value);
          return `Control mode set to ${d.value}.`;
        }
        return 'Choose keyboard or camera controls.';
      case 'request_activity_alternative':
        s.setInputMode('keyboard');
        if (active.step < 4) s.startMissionWorkout(active.step);
        return currentMission
          ? `Accessible alternative ready: ${currentMission.alternativeName}.`
          : 'Gentle seated options are available in every mission.';
      case 'show_research_evidence':
        s.setOverlay('research');
        return 'Opened the Ancient Research Library with 29 verified sources.';
      case 'open_map':
        s.setOverlay('atlas');
        return 'Opened the Realm Atlas.';
      case 'open_inventory':
        s.setOverlay('inventory');
        return 'Opened your Reliquary and Inventory.';
      case 'show_daily_restoration':
        s.setOverlay('dailyRestoration');
        return 'Opened today\'s Daily Restoration quest.';
      case 'explain_realm':
        return 'Dawn Atoll floats above the cloud sea. Its Ancient Beacon went dark, shattering the eastern causeway. Channel physical activity into Earth, Wind, Recovery, and Strength energy to restore the islands.';
      case 'save_progress':
        persistWorld(s.profile, s.world);
        persistRpg(s);
        return 'Your journey is saved safely on this device.';
      case 'get_campaign_progress':
        return `You are Explorer Level ${levelFromXp(s.xp).level}, with ${s.world.step}/4 Dawn Atoll landmarks restored and ${s.world.inventory.length}/5 kingdom relics.`;
      default:
        return currentMission
          ? `Your current objective is: ${currentMission.title}.`
          : 'Dawn Atoll is glowing bright!';
    }
  },

  resetAllLocal: () => {
    try {
      localStorage.removeItem('reprealm.welcome.v1');
      localStorage.removeItem(WORLD_KEY);
      localStorage.removeItem(RPG_KEY);
      localStorage.removeItem('reprealm.owner');
      localStorage.removeItem('reprealm.version');
    } catch {}
    set({
      profile: null,
      world: fresh() as WorldState,
      preview: null,
      xp: 0,
      energy: { earth: 0, wind: 0, strength: 0, recovery: 0, stability: 0 },
      completedMissionIds: [],
      completedLog: [],
      achievements: [],
      collectedShards: [],
      extraItems: [],
      activeDates: [],
      overlay: null,
      screen: 'menu',
      activeMissionStep: null,
      celebrationData: null,
      vitalis: 0,
      kingdomRestoration: 0,
      unlockedRegions: [],
      introSeen: false,
      dailyQuest: null,
      dailyStreak: 0,
      lastActiveDate: null,
      sessionHistory: [],
      missionPhase: 'idle',
      missionIntroTimer: null,
      deferUntil: 0,
      manuallyStartedMission: false,
    });
    if (get().missionIntroTimer) window.clearTimeout(get().missionIntroTimer);
    playerBus.restorationVisual = 0;
    playerBus.bridgeVisual = 0;
    playerBus.crystalCollectedVisual = 0;
    playerBus.bridgeCharge = 0;
    playerBus.beaconCharge = 0;
    playerBus.crystalCharge = 0;
    playerBus.heartCharge = 0;
    playerBus.energyPulse = 0;
    playerBus.bonusShardsCollected = 0;
  },
}));
