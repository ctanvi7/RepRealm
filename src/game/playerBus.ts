/**
 * Shared mutable 60fps bus between R3F world systems, character controller,
 * camera rig, audio engine, and throttled HUD listeners.
 * Avoids React rerenders inside useFrame loops.
 */

export type AnimState =
  | 'idle'
  | 'walk'
  | 'run'
  | 'jump'
  | 'land'
  | 'interact'
  | 'celebrate'
  | 'squat'
  | 'march'
  | 'stretch'
  | 'wall_press'
  | 'sit_to_stand'
  | 'seated_knee_extension'
  | 'seated_marching'
  | 'seated_arm_raise'
  | 'seated_press';

export interface CameraCue {
  target: [number, number, number];
  offset: [number, number, number];
  until: number;
}

export interface PlayerBusState {
  // Character physics state
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  grounded: boolean;
  speed: number;
  anim: AnimState;
  exerciseAnim: AnimState;
  animTimer: number;
  demoSpeed: number;
  footstepAccum: number;

  // Camera orbit state
  camYaw: number;
  camPitch: number;
  camDist: number;
  camCue: CameraCue | null;

  // Controls
  joystickX: number;
  joystickY: number;
  jumpRequested: boolean;
  interactRequested: boolean;
  runningToggle: boolean;
  controlsEnabled: boolean;

  // World visual interpolation (0 = dormant, 1 = restored)
  restorationVisual: number;
  bridgeVisual: number;
  beaconPulse: number;
  crystalCollectedVisual: number;
  bridgeCharge: number;
  beaconCharge: number;
  crystalCharge: number;
  heartCharge: number;
  energyPulse: number;
  bonusShardsCollected: number;
  respawnFlash: number;

  // Proximity detection
  nearbyId: string | null;
  nearbyLabel: string | null;
  nearbyAction: string | null;

  // Nova visual mood
  novaMood: 'idle' | 'listening' | 'thinking' | 'speaking';

  // Quest target position (world coords) for compass/minimap
  questTarget: [number, number, number];

  // Performance stats
  fps: number;
  drawCalls: number;
  sceneReady: boolean;
  loadingProgress: number;
}

export const SPAWN_POS: [number, number, number] = [-5.8, 0.25, 2.8];

export const playerBus: PlayerBusState = {
  x: SPAWN_POS[0],
  y: SPAWN_POS[1],
  z: SPAWN_POS[2],
  vx: 0,
  vy: 0,
  vz: 0,
  yaw: 0.72,
  grounded: true,
  speed: 0,
  anim: 'idle',
  exerciseAnim: 'idle',
  animTimer: 0,
  demoSpeed: 1,
  footstepAccum: 0,

  camYaw: 0.65,
  camPitch: 0.34,
  camDist: 8.6,
  camCue: null,

  joystickX: 0,
  joystickY: 0,
  jumpRequested: false,
  interactRequested: false,
  runningToggle: false,
  controlsEnabled: false,

  restorationVisual: 0,
  bridgeVisual: 0,
  beaconPulse: 0,
  crystalCollectedVisual: 0,
  bridgeCharge: 0,
  beaconCharge: 0,
  crystalCharge: 0,
  heartCharge: 0,
  energyPulse: 0,
  bonusShardsCollected: 0,
  respawnFlash: 0,

  nearbyId: null,
  nearbyLabel: null,
  nearbyAction: null,

  novaMood: 'idle',
  questTarget: [-4.0, 1.5, -1.6],

  fps: 60,
  drawCalls: 0,
  sceneReady: false,
  loadingProgress: 0,
};

export function triggerCameraCue(
  target: [number, number, number],
  offset: [number, number, number],
  durationSec = 3.2,
) {
  playerBus.camCue = {
    target,
    offset,
    until: performance.now() + durationSec * 1000,
  };
}

export function respawnPlayer() {
  playerBus.x = SPAWN_POS[0];
  playerBus.y = SPAWN_POS[1] + 0.6;
  playerBus.z = SPAWN_POS[2];
  playerBus.vx = 0;
  playerBus.vy = 0;
  playerBus.vz = 0;
  playerBus.yaw = 0.72;
  playerBus.grounded = false;
  playerBus.respawnFlash = 1;
}
