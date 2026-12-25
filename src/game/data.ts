import library from '../../research/raw/exercise_library.json';
import sources from '../../research/raw/research_sources.json';

export type EnergyType = 'earth' | 'wind' | 'strength' | 'stability' | 'recovery';
export type VerificationMethod = 'manual' | 'timer' | 'pose_pointer' | 'demo';

export interface ExerciseMission {
  id: string;
  step: number;
  title: string;
  subtitle: string;
  energyType: EnergyType;
  energyReward: number;
  xpReward: number;
  activityId: string;
  alternativeActivityId: string;
  mode: 'reps' | 'timer';
  targetValue: number;
  unitLabel: string;
  restSeconds: number;
  anim: 'squat' | 'march' | 'stretch' | 'interact';
  instructions: string[];
  alternativeInstructions: string[];
  alternativeName: string;
  whySelected: string;
  safetyNote: string;
  sourceIds: string[];
  worldEffect: string;

  // V3 Autonomous Story & Mission Director fields
  location: 'beacon' | 'bridge' | 'crystal' | 'heart';
  regionUnlocked: string;
  vitalisReward: number;
  restorationReward: number;
  narration: string;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  icon: string;
  category: 'exploration' | 'restoration' | 'fitness' | 'companion' | 'consistency';
}

export interface ItemDef {
  id: string;
  name: string;
  rarity: 'common' | 'rare' | 'relic' | 'mythic';
  category: 'crystal' | 'energy' | 'material' | 'quest' | 'cosmetic';
  description: string;
  use: string;
  color: string;
}

export interface ChapterMeta {
  index: number;
  chapterLabel: string;
  milestone: string;
  title: string;
  realm: string;
  artifact: string;
  summary: string;
  status: 'playable' | 'planned';
  color: string;
  accent: string;
  position: [number, number]; // percentage x,y on Realm Atlas
  missionCount: number;
}

export const ENERGY_META: Record<
  EnergyType,
  { label: string; color: string; effect: string; icon: string }
> = {
  earth: {
    label: 'Earth Energy',
    color: '#6ee7a8',
    effect: 'Powers bridge reconstruction & stone wards',
    icon: 'mountain',
  },
  wind: {
    label: 'Wind Energy',
    color: '#67e8f9',
    effect: 'Unlocks traversal currents & island exploration',
    icon: 'wind',
  },
  strength: {
    label: 'Strength Energy',
    color: '#fbbf24',
    effect: 'Ignites heavy ancient mechanisms & beacons',
    icon: 'flame',
  },
  stability: {
    label: 'Stability Energy',
    color: '#a78bfa',
    effect: 'Charges shields & harmonic astrolabe rings',
    icon: 'shield',
  },
  recovery: {
    label: 'Recovery Energy',
    color: '#f9a8d4',
    effect: 'Restores flora, calm focus & sanctuary light',
    icon: 'sparkles',
  },
};

export const EXERCISE_ENERGY_TABLE = [
  { activity: 'Squats / Sit-to-Stand', element: 'earth' as EnergyType, effect: 'Generate earth energy for bridge construction', actId: 'ACT-009' },
  { activity: 'Walking / Marching', element: 'wind' as EnergyType, effect: 'Generate exploration energy & awaken beacons', actId: 'ACT-001' },
  { activity: 'Push-ups / Wall Press', element: 'strength' as EnergyType, effect: 'Generate strength energy for ancient mechanisms', actId: 'ACT-010' },
  { activity: 'Plank / Core Brace', element: 'stability' as EnergyType, effect: 'Charge defensive & harmonic stability abilities', actId: 'ACT-013' },
  { activity: 'Stretching / Mobility', element: 'recovery' as EnergyType, effect: 'Restore recovery energy & bloom island flora', actId: 'ACT-017' },
  { activity: 'Cardio / Step-Out', element: 'wind' as EnergyType, effect: 'Generate sky-wind energy for soaring paths', actId: 'ACT-003' },
];

export const DAWN_ATOLL_MISSIONS: ExerciseMission[] = [
  {
    id: 'dawn-step-0-beacon',
    step: 0,
    title: 'The Lost Path',
    subtitle: 'Awaken the ancient transportation portal at Dawn Atoll\'s edge',
    energyType: 'wind',
    energyReward: 40,
    xpReward: 120,
    activityId: 'ACT-001',
    alternativeActivityId: 'ACT-005',
    mode: 'timer',
    targetValue: 20,
    unitLabel: 'seconds',
    restSeconds: 10,
    anim: 'march',
    instructions: [
      'Stand comfortably with space around you, or touch a chair back for balance.',
      'March gently in place at your own easy rhythm, swinging opposite arms.',
      'Breathe steadily — you should still be able to speak a short sentence.',
    ],
    alternativeName: 'Seated Marching / Arm Swing',
    alternativeInstructions: [
      'Sit tall on a sturdy chair with feet flat on the floor.',
      'Alternate gently lifting knees or swinging relaxed arms at a comfortable pace.',
      'Pause anytime if tired or uncomfortable.',
    ],
    whySelected: 'Low-impact rhythmic movement gently raises alertness and aligns with WHO adult aerobic activity guidance.',
    safetyNote: 'Stop immediately if you feel dizziness, chest tightness, sharp pain, or unusual shortness of breath.',
    sourceIds: ['SRC-001', 'SRC-003', 'SRC-006'],
    worldEffect: 'The ancient waygate stirs, its arch glowing as Vitalis flows back into the island.',
    location: 'beacon',
    regionUnlocked: 'portal-grove',
    vitalisReward: 25,
    restorationReward: 25,
    narration: 'The first waygate lies dormant, Guardian. March gently in place to awaken its power and restore the path ahead.',
  },
  {
    id: 'dawn-step-1-bridge',
    step: 1,
    title: 'The Broken Crossing',
    subtitle: 'Restore the collapsed causeway between the floating islands',
    energyType: 'earth',
    energyReward: 65,
    xpReward: 180,
    activityId: 'ACT-009',
    alternativeActivityId: 'ACT-011',
    mode: 'reps',
    targetValue: 6,
    unitLabel: 'reps',
    restSeconds: 15,
    anim: 'squat',
    instructions: [
      'Stand with feet about shoulder-width apart facing the bridge chasm.',
      'Sit your hips back slightly into a comfortable shallow squat or chair sit-to-stand.',
      'Press smoothly back up and confirm each rep when ready.',
    ],
    alternativeName: 'Supported Chair Sit-to-Stand or Seated Knee Extension',
    alternativeInstructions: [
      'Sit near the front edge of a stable chair.',
      'Either stand halfway/fully using armrests, or smoothly extend one leg at a time while seated.',
      'Move slowly with steady breathing — comfort always beats depth.',
    ],
    whySelected: 'Lower-body functional strengthening supports daily mobility and balance across adult age groups.',
    safetyNote: 'Never push into knee or hip pain. Keep knees aligned comfortably over toes and stop if dizzy.',
    sourceIds: ['SRC-001', 'SRC-003', 'SRC-006'],
    worldEffect: 'Golden Vitalis surges across the chasm as sculpted planks and stone piers rise into place.',
    location: 'bridge',
    regionUnlocked: 'causeway',
    vitalisReward: 40,
    restorationReward: 25,
    narration: 'The causeway has collapsed. Perform squats to generate Earth Energy and rebuild the bridge to the crystal sanctum.',
  },
  {
    id: 'dawn-step-2-crystal',
    step: 2,
    title: 'The Sleeping Crystal',
    subtitle: 'Recharge the dormant Vitalis crystal in the Eastern Sanctum',
    energyType: 'recovery',
    energyReward: 50,
    xpReward: 160,
    activityId: 'ACT-017',
    alternativeActivityId: 'ACT-019',
    mode: 'timer',
    targetValue: 18,
    unitLabel: 'seconds',
    restSeconds: 10,
    anim: 'stretch',
    instructions: [
      'Stand or sit tall with relaxed shoulders.',
      'Gently roll your shoulders back and open your chest as you inhale softly.',
      'Slowly exhale and reach arms wide like wings to harmonize with the crystal.',
    ],
    alternativeName: 'Gentle Seated Shoulder Rolls & Breath',
    alternativeInstructions: [
      'Rest hands on your thighs or chair arms.',
      'Make small, smooth backward circles with your shoulders while breathing evenly.',
      'Skip overhead reaching if shoulders feel tight.',
    ],
    whySelected: 'Mobility and calming breathwork pair naturally with recovery moments and reduce desk stiffness.',
    safetyNote: 'Stay within a pain-free range of motion; avoid forcing any joint stretch.',
    sourceIds: ['SRC-001', 'SRC-003'],
    worldEffect: 'The luminous Vitalis crystal detaches from its shrine and bonds to your explorer’s pack, shedding light across the realm.',
    location: 'crystal',
    regionUnlocked: 'crystal-sanctum',
    vitalisReward: 35,
    restorationReward: 25,
    narration: 'A sleeping crystal holds the realm’s light. Reach and roll your shoulders to recharge its Vitalis.',
  },
  {
    id: 'dawn-step-3-restore',
    step: 3,
    title: 'Heart of the Island',
    subtitle: 'Restore Dawn Atoll\'s central energy source',
    energyType: 'strength',
    energyReward: 85,
    xpReward: 260,
    activityId: 'ACT-010',
    alternativeActivityId: 'ACT-015',
    mode: 'reps',
    targetValue: 5,
    unitLabel: 'reps',
    restSeconds: 15,
    anim: 'interact',
    instructions: [
      'Place hands against a wall or sturdy table at chest height (or perform gentle standing presses).',
      'Lower your chest gently toward your hands, then press steadily back out.',
      'Exhale on the press as you channel Strength Energy into the beacon core.',
    ],
    alternativeName: 'Seated Chest Press / Isometric Palm Press',
    alternativeInstructions: [
      'Sit upright and press your palms together gently in front of your chest for 3 seconds.',
      'Release, breathe deeply, and repeat calmly.',
      'Keep shoulders relaxed away from your ears.',
    ],
    whySelected: 'Upper-body pushing movements balance the session alongside aerobic, lower-body, and mobility work.',
    safetyNote: 'Avoid holding your breath. Use a lighter angle or seated palm press anytime for comfort.',
    sourceIds: ['SRC-001', 'SRC-003', 'SRC-006'],
    worldEffect: 'Dawn Atoll awakens in radiant sunlight — lanterns ignite, flora blooms, and a sky beam pierces the clouds.',
    location: 'heart',
    regionUnlocked: 'dawn-heart',
    vitalisReward: 50,
    restorationReward: 25,
    narration: 'The heart of the island awaits. Channel your strength into the beacon core to restore Dawn Atoll.',
  },
];

export const CHAPTER_ATLAS: ChapterMeta[] = [
  {
    index: 0,
    chapterLabel: 'Chapter I · Prologue',
    milestone: 'First Session → 1 Month',
    title: 'The Awakening',
    realm: 'Dawn Atoll',
    artifact: 'Sky Crystal',
    summary: 'Restore the ancient beacon, rebuild the fallen causeway, and bring sunlight back to the starting islands.',
    status: 'playable',
    color: '#62ffd4',
    accent: '#fbbf24',
    position: [22, 56],
    missionCount: 4,
  },
  {
    index: 1,
    chapterLabel: 'Chapter II',
    milestone: '3 Months Consistency',
    title: 'The Lost Frontier',
    realm: 'Verdant Kingdom',
    artifact: 'Verdant Compass',
    summary: 'Canopy bridges, giant wind-mills, and lateral balance expeditions deep inside emerald cloud forests.',
    status: 'planned',
    color: '#86efac',
    accent: '#34d399',
    position: [40, 32],
    missionCount: 4,
  },
  {
    index: 2,
    chapterLabel: 'Chapter III',
    milestone: '6 Months Consistency',
    title: 'The Shattered Kingdoms',
    realm: 'Ember Highlands',
    artifact: 'Royal Sigil',
    summary: 'Sun-forged terraces, volcanic sky arches, and multi-move strength quests uniting fractured guild harbours.',
    status: 'planned',
    color: '#fdba74',
    accent: '#f97316',
    position: [60, 62],
    missionCount: 4,
  },
  {
    index: 3,
    chapterLabel: 'Chapter IV',
    milestone: '9 Months Consistency',
    title: 'Ascension',
    realm: 'Celestial Archipelago',
    artifact: 'Cloud Lens',
    summary: 'High-altitude starlight observatories connected by wind streams and mindful recovery sanctuaries.',
    status: 'planned',
    color: '#93c5fd',
    accent: '#6366f1',
    position: [74, 28],
    missionCount: 4,
  },
  {
    index: 4,
    chapterLabel: 'Chapter V',
    milestone: '12 Months Consistency',
    title: 'Legacy',
    realm: 'Crown of the Realms',
    artifact: 'Founder’s Prism',
    summary: 'Unite all floating kingdoms above the golden meridian and dedicate your lasting sanctuary.',
    status: 'planned',
    color: '#fde68a',
    accent: '#f59e0b',
    position: [86, 48],
    missionCount: 4,
  },
];

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'first-step', title: 'Wings of Dawn', description: 'Set foot on Dawn Atoll and begin your adventure.', icon: 'compass', category: 'exploration' },
  { id: 'beacon-spark', title: 'Spark of Hope', description: 'Awaken the dormant beacon dais with exploration energy.', icon: 'sun', category: 'restoration' },
  { id: 'bridge-builder', title: 'Causeway Weaver', description: 'Reconstruct the fallen bridge between the floating islands.', icon: 'hammer', category: 'restoration' },
  { id: 'crystal-bearer', title: 'Sky Crystal Bearer', description: 'Recover the luminous Sky Crystal from the Eastern Sanctum.', icon: 'gem', category: 'exploration' },
  { id: 'dawn-restored', title: 'Keeper of Dawn Atoll', description: 'Transform Dawn Atoll by restoring the Ancient Beacon.', icon: 'crown', category: 'restoration' },
  { id: 'shard-hunter', title: 'Wind Shard Seeker', description: 'Discover a hidden sky shard perched on the overlook islets.', icon: 'sparkles', category: 'exploration' },
  { id: 'nova-friend', title: 'Echoes of NOVA', description: 'Converse with or issue a command to NOVA.', icon: 'mic', category: 'companion' },
  { id: 'mindful-mover', title: 'Sustainable Adventurer', description: 'Complete a mission using either full or accessible seated mode.', icon: 'heart', category: 'fitness' },
];

export const ITEMS: Record<string, ItemDef> = {
  'Sky crystal': {
    id: 'sky-crystal',
    name: 'Sky Crystal',
    rarity: 'relic',
    category: 'quest',
    description: 'A humming prismatic shard from the Eastern Sanctum of Dawn Atoll.',
    use: 'Powers the Ancient Beacon to restore daylight across the floating islands.',
    color: '#62ffd4',
  },
  'Verdant compass': {
    id: 'verdant-compass',
    name: 'Verdant Compass',
    rarity: 'relic',
    category: 'quest',
    description: 'An heirloom needle aligned to living cloud-forest roots.',
    use: 'Planned reward for Chapter II: Verdant Kingdom.',
    color: '#86efac',
  },
  'Royal sigil': {
    id: 'royal-sigil',
    name: 'Royal Sigil',
    rarity: 'relic',
    category: 'quest',
    description: 'Crest of the united sky harbours.',
    use: 'Planned reward for Chapter III: Ember Highlands.',
    color: '#fbbf24',
  },
  'Cloud lens': {
    id: 'cloud-lens',
    name: 'Cloud Lens',
    rarity: 'mythic',
    category: 'quest',
    description: 'Polished starlight glass from the Celestial Archipelago.',
    use: 'Planned reward for Chapter IV: Celestial Archipelago.',
    color: '#93c5fd',
  },
  'Founder’s prism': {
    id: 'founders-prism',
    name: 'Founder’s Prism',
    rarity: 'mythic',
    category: 'quest',
    description: 'Refracts all five elements into harmonic dawn light.',
    use: 'Planned reward for Chapter V: Crown of the Realms.',
    color: '#fde68a',
  },
  'Dawnstone': {
    id: 'dawnstone',
    name: 'Dawnstone Fragment',
    rarity: 'common',
    category: 'material',
    description: 'Warm limestone infused with residual beacon energy.',
    use: 'Used to mend floating bridges and ancient sanctuary arches.',
    color: '#d6c398',
  },
  'Wind Shard': {
    id: 'wind-shard',
    name: 'Sky Wind Shard',
    rarity: 'rare',
    category: 'crystal',
    description: 'A resonant feather-light crystal collected from the overlook islets.',
    use: 'Grants bonus XP and illuminates explorer trail particles.',
    color: '#67e8f9',
  },
  'Wayfarer Cloak': {
    id: 'wayfarer-cloak',
    name: 'Wayfarer’s Dawn Cloak',
    rarity: 'rare',
    category: 'cosmetic',
    description: 'Woven mantle gifted to guardians who restore Dawn Atoll.',
    use: 'Equip your signature cloak hue in Fitness Profile.',
    color: '#f5b864',
  },
};

export const LOADING_TIPS = [
  'Rest days are part of the adventure — RepRealm never resets your progress for taking a break.',
  'Every exercise mission offers an accessible seated or low-impact alternative.',
  'Hold and drag anywhere in the world to orbit your camera, or scroll to zoom.',
  'Press E or Space near glowing shrines, bridges, and crystals to interact.',
  'You can speak to NOVA in English, Hindi, Telugu, or Kannada when live Sarvam voice is configured.',
  'Explore the northern stepping islets to discover hidden Sky Wind Shards.',
];

export const RESEARCH_ACTIVITIES = library.activities;
export const RESEARCH_SOURCES = sources.sources;

export function getSourceById(id: string) {
  return RESEARCH_SOURCES.find((s) => s.source_id === id);
}

export function getActivityById(id: string) {
  return RESEARCH_ACTIVITIES.find((a) => a.activity_id === id);
}

export function levelFromXp(xp: number) {
  const level = Math.floor(Math.sqrt(Math.max(0, xp) / 110)) + 1;
  const currentThreshold = Math.pow(level - 1, 2) * 110;
  const nextThreshold = Math.pow(level, 2) * 110;
  const progress = nextThreshold > currentThreshold
    ? (xp - currentThreshold) / (nextThreshold - currentThreshold)
    : 1;
  return { level, xpIntoLevel: xp - currentThreshold, xpForNext: nextThreshold - currentThreshold, progress };
}
