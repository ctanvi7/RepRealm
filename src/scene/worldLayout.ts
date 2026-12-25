/**
 * Deterministic geometry, heightfield, collision, and interactables layout for Dawn Atoll.
 * Keeps character movement, bridge restoration, ruins, and minimap 100% synchronized.
 */

export interface IslandDef {
  id: string;
  x: number;
  y: number;
  z: number;
  radius: number;
  depth: number;
  daisY?: number;
}

export interface ObstacleDef {
  x: number;
  z: number;
  r: number;
  label?: string;
}

export interface ShardDef {
  id: string;
  x: number;
  y: number;
  z: number;
}

export const MAIN_ISLAND: IslandDef = {
  id: 'main',
  x: -4.6,
  y: 0,
  z: 0.4,
  radius: 7.4,
  depth: 6.4,
};

export const CRYSTAL_ISLAND: IslandDef = {
  id: 'crystal',
  x: 11.2,
  y: 0.35,
  z: -0.3,
  radius: 5.5,
  depth: 5.4,
};

export const OVERLOOK_ISLETS: IslandDef[] = [
  { id: 'north-1', x: -1.8, y: 0.65, z: -8.6, radius: 2.3, depth: 3.1 },
  { id: 'north-2', x: 2.9, y: 1.05, z: -9.8, radius: 2.6, depth: 3.4 },
  { id: 'west-1', x: -13.2, y: 0.5, z: -3.2, radius: 2.4, depth: 3.3 },
];

export const BEACON_POS: [number, number, number] = [-4.6, 0.55, -1.9];
export const BRIDGE_ANCHOR_LEFT: [number, number, number] = [2.2, 0.18, 0.12];
export const BRIDGE_ANCHOR_RIGHT: [number, number, number] = [6.3, 0.32, -0.1];
export const CRYSTAL_SHRINE_POS: [number, number, number] = [11.6, 0.72, -0.4];

export const BONUS_SHARDS: ShardDef[] = [
  { id: 'shard-north-overlook', x: 2.9, y: 2.25, z: -9.8 },
  { id: 'shard-west-ridge', x: -13.2, y: 1.7, z: -3.2 },
  { id: 'shard-east-edge', x: 13.8, y: 1.55, z: 2.3 },
];

// Decorative distant floating kingdoms (non-colliding horizon scale)
export const DISTANT_ISLANDS: Array<{
  pos: [number, number, number];
  r: number;
  depth: number;
  hasTower?: boolean;
}> = [
  { pos: [-26, 2.5, -28], r: 7.5, depth: 9, hasTower: true },
  { pos: [24, 5.2, -32], r: 9.2, depth: 11, hasTower: true },
  { pos: [4, -4.5, -36], r: 6.0, depth: 7.5 },
  { pos: [-34, -2.5, 4], r: 5.8, depth: 7.2 },
  { pos: [34, 1.5, 10], r: 6.5, depth: 8.5 },
  { pos: [0, 8.5, -48], r: 12.0, depth: 14, hasTower: true },
];

// Solid obstacles on walkable islands (prevent clipping into beacon pillars/shrine center)
export const OBSTACLES: ObstacleDef[] = [
  { x: -4.6, z: -1.9, r: 0.95, label: 'beacon-core' },
  { x: -6.35, z: -1.9, r: 0.42 },
  { x: -2.85, z: -1.9, r: 0.42 },
  { x: -4.6, z: -3.65, r: 0.42 },
  { x: 11.6, z: -0.4, r: 0.85, label: 'crystal-pedestal' },
  // Trees on main island
  { x: -8.9, z: 1.8, r: 0.55 },
  { x: -8.2, z: -2.9, r: 0.55 },
  { x: -1.2, z: -4.3, r: 0.55 },
  { x: -9.8, z: -0.5, r: 0.5 },
  { x: 13.7, z: -3.0, r: 0.52 },
  { x: 9.4, z: 3.1, r: 0.5 },
];

export const MAIN_TREES: Array<{ pos: [number, number, number]; scale: number; tint: string }> = [
  { pos: [-8.9, 0.05, 1.8], scale: 1.18, tint: '#3f966a' },
  { pos: [-8.2, 0.05, -2.9], scale: 1.32, tint: '#4ca471' },
  { pos: [-9.8, 0.05, -0.5], scale: 0.92, tint: '#5cb176' },
  { pos: [-1.2, 0.05, -4.3], scale: 1.12, tint: '#439c68' },
  { pos: [-6.6, 0.05, 5.2], scale: 0.88, tint: '#53aa71' },
  { pos: [-2.4, 0.05, 4.9], scale: 0.95, tint: '#3b8c63' },
  // Crystal island trees
  { pos: [13.7, 0.35, -3.0], scale: 1.25, tint: '#48a478' },
  { pos: [9.4, 0.35, 3.1], scale: 1.05, tint: '#5bb47e' },
  { pos: [14.1, 0.35, 1.2], scale: 0.86, tint: '#3e926a' },
  // Overlook islets
  { pos: [-2.3, 0.65, -9.2], scale: 0.85, tint: '#4da675' },
  { pos: [3.8, 1.05, -10.5], scale: 1.02, tint: '#5ab37b' },
  { pos: [-14.0, 0.5, -3.6], scale: 0.95, tint: '#459e72' },
];

export const LANTERNS: Array<{ pos: [number, number, number] }> = [
  { pos: [-2.2, 0.0, 1.5] },
  { pos: [-2.1, 0.0, -0.9] },
  { pos: [-6.9, 0.0, 1.3] },
  { pos: [1.5, 0.0, 1.0] },
  { pos: [1.5, 0.0, -0.7] },
  { pos: [6.8, 0.35, 0.85] },
  { pos: [6.8, 0.35, -1.0] },
  { pos: [10.0, 0.35, -2.0] },
  { pos: [10.0, 0.35, 1.2] },
];

export const RESPAWN_Y = -9.5;

/**
 * Returns the walkable ground height at (x, z), or null if over open sky.
 */
export function getGroundHeight(x: number, z: number, bridgeRestored: boolean): number | null {
  // 1. Main starting island (slightly domed grassy surface + raised beacon dais)
  const dm = Math.hypot(x - MAIN_ISLAND.x, z - MAIN_ISLAND.z);
  if (dm <= MAIN_ISLAND.radius - 0.15) {
    const db = Math.hypot(x - BEACON_POS[0], z - BEACON_POS[2]);
    let h = MAIN_ISLAND.y + Math.max(0, (1 - (dm / MAIN_ISLAND.radius) ** 2) * 0.24);
    if (db < 2.95) h = Math.max(h, 0.28);
    if (db < 2.15) h = Math.max(h, 0.52);
    return h;
  }

  // 2. Eastern crystal sanctum island
  const dc = Math.hypot(x - CRYSTAL_ISLAND.x, z - CRYSTAL_ISLAND.z);
  if (dc <= CRYSTAL_ISLAND.radius - 0.15) {
    const ds = Math.hypot(x - CRYSTAL_SHRINE_POS[0], z - CRYSTAL_SHRINE_POS[2]);
    let h = CRYSTAL_ISLAND.y + Math.max(0, (1 - (dc / CRYSTAL_ISLAND.radius) ** 2) * 0.2);
    if (ds < 2.3) h = Math.max(h, 0.68);
    return h;
  }

  // 3. Stepping overlook islets (jumpable!)
  for (const isl of OVERLOOK_ISLETS) {
    const d = Math.hypot(x - isl.x, z - isl.z);
    if (d <= isl.radius - 0.12) {
      return isl.y + Math.max(0, (1 - (d / isl.radius) ** 2) * 0.14);
    }
  }

  // 4. Bridge corridor between main island and crystal island (when restored)
  if (bridgeRestored) {
    const x1 = 1.85;
    const x2 = 6.75;
    if (x >= x1 && x <= x2) {
      const t = (x - x1) / (x2 - x1);
      const centerZ = 0.15 * (1 - t) + -0.12 * t;
      if (Math.abs(z - centerZ) <= 1.38) {
        const arch = Math.sin(t * Math.PI) * 0.28;
        return 0.18 * (1 - t) + 0.36 * t + arch;
      }
    }
  } else {
    // Broken partial stub on starting side so player can visually inspect the gap
    if (x >= 1.8 && x <= 3.1 && Math.abs(z - 0.12) <= 1.2) {
      return 0.16;
    }
  }

  return null;
}

export function resolveObstacles(x: number, z: number, radius = 0.36): [number, number] {
  let rx = x;
  let rz = z;
  for (const obs of OBSTACLES) {
    const dx = rx - obs.x;
    const dz = rz - obs.z;
    const dist = Math.hypot(dx, dz);
    const minD = obs.r + radius;
    if (dist < minD && dist > 0.0001) {
      const push = (minD - dist) / dist;
      rx += dx * push;
      rz += dz * push;
    }
  }
  return [rx, rz];
}

export function getQuestTarget(step: number): [number, number, number] {
  if (step === 0) return [BEACON_POS[0], 2.0, BEACON_POS[2]];
  if (step === 1) return [3.0, 1.0, 0.05];
  if (step === 2) return [CRYSTAL_SHRINE_POS[0], 2.0, CRYSTAL_SHRINE_POS[2]];
  if (step === 3) return [BEACON_POS[0], 2.2, BEACON_POS[2]];
  return [BEACON_POS[0], 3.0, BEACON_POS[2]];
}

export function getNearbyInteractable(
  x: number,
  z: number,
  step: number,
): { id: string; label: string; action: string; step: number } | null {
  const distBeacon = Math.hypot(x - BEACON_POS[0], z - BEACON_POS[2]);
  const distBridge = Math.hypot(x - 2.6, z - 0.1);
  const distCrystal = Math.hypot(x - CRYSTAL_SHRINE_POS[0], z - CRYSTAL_SHRINE_POS[2]);

  if (step === 0 && distBeacon < 4.2) {
    return { id: 'beacon', label: 'Dormant Beacon', action: 'Awaken Beacon (Exercise)', step: 0 };
  }
  if (step === 1 && distBridge < 4.2) {
    return { id: 'bridge', label: 'Shattered Causeway', action: 'Rebuild Bridge (Exercise)', step: 1 };
  }
  if (step === 2 && distCrystal < 3.9) {
    return { id: 'crystal', label: 'Sky Crystal Shrine', action: 'Attune Crystal (Exercise)', step: 2 };
  }
  if (step === 3 && distBeacon < 4.4) {
    return { id: 'beacon-restore', label: 'Ancient Beacon Core', action: 'Restore Dawn Atoll', step: 3 };
  }
  if (step >= 4 && distBeacon < 4.2) {
    return { id: 'atlas-portal', label: 'Restored Beacon', action: 'Open Realm Atlas', step: 4 };
  }
  return null;
}
