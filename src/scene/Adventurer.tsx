import React, { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { soundEngine } from '../game/audio';
import { playerBus, respawnPlayer } from '../game/playerBus';
import { useGameStore } from '../state/gameStore';
import {
  BONUS_SHARDS,
  RESPAWN_Y,
  getGroundHeight,
  getNearbyInteractable,
  getQuestTarget,
  resolveObstacles,
} from './worldLayout';

const keys: Record<string, boolean> = {};

export default function Adventurer() {
  const rootRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const cloakRef = useRef<THREE.Mesh>(null);
  const scarfRef = useRef<THREE.Mesh>(null);
  const novaRef = useRef<THREE.Group>(null);
  const novaCoreRef = useRef<THREE.Mesh>(null);
  const novaRing1Ref = useRef<THREE.Mesh>(null);
  const novaRing2Ref = useRef<THREE.Mesh>(null);
  const shadowRef = useRef<THREE.Mesh>(null);

  const profileColor = useGameStore((s) => s.profile?.color) || '#e5a95e';
  const variationCompanion = useGameStore((s) => s.preview?.variation?.companion);
  const reducedMotion = useGameStore((s) => s.graphics.reducedMotion);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest('input,textarea,select')) return;
      keys[e.code] = true;
      if (e.code === 'Space' && playerBus.controlsEnabled && !e.repeat) {
        if (playerBus.nearbyId) {
          playerBus.interactRequested = true;
        } else {
          playerBus.jumpRequested = true;
        }
      }
      if ((e.code === 'KeyE' || e.code === 'KeyF') && playerBus.controlsEnabled && !e.repeat) {
        playerBus.interactRequested = true;
      }
    };
    const up = (e: KeyboardEvent) => {
      keys[e.code] = false;
    };
    const blur = () => {
      Object.keys(keys).forEach((k) => {
        keys[k] = false;
      });
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
    };
  }, []);

  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const t = clock.elapsedTime;
    const state = useGameStore.getState();
    const activeWorld = state.preview || state.world;
    const bridgeRestored = activeWorld.step >= 2 || playerBus.bridgeVisual > 0.55;

    // Update quest target for compass & minimap
    playerBus.questTarget = getQuestTarget(activeWorld.step);

    // Handle active workout animation override
    const inWorkout = state.overlay === 'workout';
    const activeMission =
      inWorkout && state.activeMissionStep !== null
        ? state.activeMissionStep
        : null;

    // 1. Movement & Physics
    if (playerBus.controlsEnabled) {
      let inputX = playerBus.joystickX;
      let inputZ = -playerBus.joystickY;
      if (keys['KeyW'] || keys['ArrowUp']) inputZ -= 1;
      if (keys['KeyS'] || keys['ArrowDown']) inputZ += 1;
      if (keys['KeyA'] || keys['ArrowLeft']) inputX -= 1;
      if (keys['KeyD'] || keys['ArrowRight']) inputX += 1;

      const len = Math.hypot(inputX, inputZ);
      const isRunning = keys['ShiftLeft'] || keys['ShiftRight'] || playerBus.runningToggle || len > 0.85;
      if (len > 0.01) {
        const nx = inputX / Math.max(1, len);
        const nz = inputZ / Math.max(1, len);
        // Rotate movement relative to camera yaw
        const sinY = Math.sin(playerBus.camYaw);
        const cosY = Math.cos(playerBus.camYaw);
        const worldDirX = nx * cosY + nz * sinY;
        const worldDirZ = -nx * sinY + nz * cosY;
        const maxSpeed = isRunning ? 6.6 : 4.2;
        const accel = playerBus.grounded ? 14 : 6.5;
        playerBus.vx = THREE.MathUtils.lerp(playerBus.vx, worldDirX * maxSpeed, Math.min(1, accel * dt));
        playerBus.vz = THREE.MathUtils.lerp(playerBus.vz, worldDirZ * maxSpeed, Math.min(1, accel * dt));

        // Smooth facing angle
        const targetYaw = Math.atan2(worldDirX, worldDirZ);
        let diff = targetYaw - playerBus.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        playerBus.yaw += diff * Math.min(1, dt * 11);
      } else {
        const drag = playerBus.grounded ? 11 : 2.5;
        playerBus.vx = THREE.MathUtils.lerp(playerBus.vx, 0, Math.min(1, drag * dt));
        playerBus.vz = THREE.MathUtils.lerp(playerBus.vz, 0, Math.min(1, drag * dt));
      }

      // Jump
      if (playerBus.jumpRequested && playerBus.grounded) {
        playerBus.vy = 6.9;
        playerBus.grounded = false;
        playerBus.anim = 'jump';
        soundEngine.playJump();
      }
      playerBus.jumpRequested = false;

      // Gravity
      playerBus.vy -= 18.5 * dt;

      // Integrate & resolve obstacle collisions
      let nextX = playerBus.x + playerBus.vx * dt;
      let nextZ = playerBus.z + playerBus.vz * dt;
      [nextX, nextZ] = resolveObstacles(nextX, nextZ, 0.36);

      // Ground check
      const groundY = getGroundHeight(nextX, nextZ, bridgeRestored);
      let nextY = playerBus.y + playerBus.vy * dt;
      const wasGrounded = playerBus.grounded;

      if (groundY !== null && nextY <= groundY && playerBus.vy <= 0 && playerBus.y >= groundY - 0.85) {
        nextY = groundY;
        if (!wasGrounded && playerBus.vy < -3.5) {
          soundEngine.playLand();
          playerBus.anim = 'land';
          playerBus.animTimer = 0.22;
        }
        playerBus.vy = 0;
        playerBus.grounded = true;
      } else if (groundY !== null && Math.abs(nextY - groundY) < 0.25 && playerBus.vy <= 0 && wasGrounded) {
        nextY = groundY;
        playerBus.vy = 0;
      } else {
        playerBus.grounded = false;
      }

      playerBus.x = nextX;
      playerBus.y = nextY;
      playerBus.z = nextZ;

      // Safe respawn if player falls off floating islands
      if (playerBus.y < RESPAWN_Y) {
        respawnPlayer();
        state.showToast('Wind currents carried you safely back to Dawn Atoll.', 'info');
      }

      // Check bonus shard pickups
      if (!state.preview) {
        for (const shard of BONUS_SHARDS) {
          if (state.collectedShards.includes(shard.id)) continue;
          if (Math.hypot(playerBus.x - shard.x, playerBus.z - shard.z) < 1.35 && Math.abs(playerBus.y - shard.y + 0.9) < 2.2) {
            state.collectShard(shard.id);
          }
        }
      }

      // Nearby interactables
      const nearby = getNearbyInteractable(playerBus.x, playerBus.z, activeWorld.step);
      playerBus.nearbyId = nearby?.id ?? null;
      playerBus.nearbyLabel = nearby?.label ?? null;
      playerBus.nearbyAction = nearby?.action ?? null;

      if (playerBus.interactRequested && nearby) {
        playerBus.interactRequested = false;
        playerBus.anim = 'interact';
        playerBus.animTimer = 0.55;
        if (nearby.step >= 4) {
          state.setOverlay('atlas');
        } else {
          state.introduceMission(nearby.step);
        }
      } else {
        playerBus.interactRequested = false;
      }
    } else {
      playerBus.vx = 0;
      playerBus.vz = 0;
      const groundY = getGroundHeight(playerBus.x, playerBus.z, bridgeRestored);
      if (groundY !== null) playerBus.y = THREE.MathUtils.lerp(playerBus.y, groundY, Math.min(1, dt * 8));
    }

    if (playerBus.respawnFlash > 0) {
      playerBus.respawnFlash = Math.max(0, playerBus.respawnFlash - dt * 2.2);
    }

    playerBus.speed = Math.hypot(playerBus.vx, playerBus.vz);

    // Choose animation state
    if (playerBus.animTimer > 0) {
      playerBus.animTimer -= dt;
    } else if (activeMission !== null) {
      const exerciseAnimations = ['squat', 'march', 'stretch', 'interact', 'wall_press', 'sit_to_stand', 'seated_knee_extension', 'seated_marching', 'seated_arm_raise', 'seated_press'];
      if (!exerciseAnimations.includes(playerBus.anim)) {
        playerBus.anim = playerBus.exerciseAnim !== 'idle'
          ? playerBus.exerciseAnim
          : activeMission === 1 ? 'squat' : activeMission === 0 ? 'march' : activeMission === 2 ? 'stretch' : 'wall_press';
      }
    } else if (!playerBus.grounded) {
      playerBus.anim = 'jump';
    } else if (playerBus.speed > 4.9) {
      playerBus.anim = 'run';
    } else if (playerBus.speed > 0.35) {
      playerBus.anim = 'walk';
    } else {
      playerBus.anim = 'idle';
    }

    // Footsteps audio
    if (playerBus.grounded && playerBus.speed > 0.6 && playerBus.controlsEnabled) {
      playerBus.footstepAccum += playerBus.speed * dt;
      const stepDist = playerBus.anim === 'run' ? 2.1 : 1.75;
      if (playerBus.footstepAccum >= stepDist) {
        playerBus.footstepAccum = 0;
        soundEngine.playFootstep(playerBus.anim === 'run');
      }
    }

    // Apply transform to character group
    const root = rootRef.current;
    if (root) {
      root.position.set(playerBus.x, playerBus.y, playerBus.z);
      root.rotation.y = playerBus.yaw;
    }

    // Soft blob ground shadow under explorer
    if (shadowRef.current) {
      const gy = getGroundHeight(playerBus.x, playerBus.z, bridgeRestored);
      if (gy !== null) {
        const hDiff = Math.max(0, playerBus.y - gy);
        shadowRef.current.visible = true;
        shadowRef.current.position.set(playerBus.x, gy + 0.03, playerBus.z);
        const s = Math.max(0.35, 1 - hDiff * 0.14);
        shadowRef.current.scale.set(s, s, 1);
      } else {
        shadowRef.current.visible = false;
      }
    }

    // 2. Procedural Skeletal Animation
    const body = bodyRef.current;
    const head = headRef.current;
    const lArm = leftArmRef.current;
    const rArm = rightArmRef.current;
    const lLeg = leftLegRef.current;
    const rLeg = rightLegRef.current;
    const cloak = cloakRef.current;
    const scarf = scarfRef.current;

    if (body && head && lArm && rArm && lLeg && rLeg && cloak && scarf) {
      const a = playerBus.anim;
      const motionScale = reducedMotion ? 0.35 : 1;
      const demoT = t * playerBus.demoSpeed;

      // Smoothly reset defaults
      body.position.y = 0;
      body.rotation.x = 0;
      body.scale.set(1, 1, 1);
      head.rotation.x = 0;
      head.rotation.y = 0;

      if (a === 'idle') {
        const breathe = Math.sin(demoT * 2.2) * 0.025 * motionScale;
        body.position.y = breathe;
        lArm.rotation.x = Math.sin(demoT * 2.2) * 0.04;
        rArm.rotation.x = -Math.sin(demoT * 2.2) * 0.04;
        lArm.rotation.z = 0.16;
        rArm.rotation.z = -0.16;
        lLeg.rotation.x = 0;
        rLeg.rotation.x = 0;
        head.rotation.y = Math.sin(t * 0.65) * 0.14 * motionScale;
        cloak.rotation.x = 0.14 + Math.sin(t * 3.1) * 0.06;
        scarf.rotation.x = 0.25 + Math.sin(t * 4.2) * 0.14;
      } else if (a === 'walk' || a === 'run') {
        const freq = a === 'run' ? 12.5 : 8.2;
        const amp = a === 'run' ? 0.85 : 0.52;
        const swing = Math.sin(t * freq);
        body.position.y = Math.abs(Math.cos(t * freq)) * (a === 'run' ? 0.11 : 0.055);
        body.rotation.x = a === 'run' ? 0.22 : 0.07;
        lLeg.rotation.x = swing * amp;
        rLeg.rotation.x = -swing * amp;
        lArm.rotation.x = -swing * amp * 0.85;
        rArm.rotation.x = swing * amp * 0.85;
        lArm.rotation.z = 0.18;
        rArm.rotation.z = -0.18;
        cloak.rotation.x = (a === 'run' ? 0.55 : 0.3) + Math.abs(swing) * 0.12;
        scarf.rotation.x = (a === 'run' ? 1.05 : 0.55) + Math.sin(t * freq * 1.3) * 0.2;
      } else if (a === 'jump') {
        body.position.y = 0.05;
        lLeg.rotation.x = 0.48;
        rLeg.rotation.x = -0.32;
        lArm.rotation.x = -0.7;
        rArm.rotation.x = -0.5;
        lArm.rotation.z = 0.42;
        rArm.rotation.z = -0.42;
        cloak.rotation.x = 0.65;
        scarf.rotation.x = 0.9;
      } else if (a === 'land') {
        body.scale.set(1.12, 0.84, 1.12);
        lLeg.rotation.x = 0.22;
        rLeg.rotation.x = 0.22;
        cloak.rotation.x = 0.2;
      } else if (a === 'celebrate') {
        body.position.y = Math.abs(Math.sin(t * 7)) * 0.22;
        lArm.rotation.x = -2.4 + Math.sin(t * 10) * 0.2;
        rArm.rotation.x = -2.4 - Math.sin(t * 10) * 0.2;
        lArm.rotation.z = 0.38;
        rArm.rotation.z = -0.38;
        lLeg.rotation.x = 0;
        rLeg.rotation.x = 0;
        cloak.rotation.x = 0.25;
      } else if (a === 'squat') {
        const s = (Math.sin(demoT * 2.5) + 1) * 0.5;
        body.position.y = -s * 0.34;
        body.rotation.x = s * 0.22;
        lLeg.rotation.x = -s * 0.65;
        rLeg.rotation.x = -s * 0.65;
        lArm.rotation.x = -s * 1.1;
        rArm.rotation.x = -s * 1.1;
        cloak.rotation.x = 0.2 + s * 0.3;
      } else if (a === 'march') {
        const sw = Math.sin(demoT * 5.2);
        lLeg.rotation.x = sw * 0.72;
        rLeg.rotation.x = -sw * 0.72;
        lArm.rotation.x = -sw * 0.65;
        rArm.rotation.x = sw * 0.65;
        body.position.y = Math.abs(sw) * 0.06;
      } else if (a === 'stretch') {
        const sw = (Math.sin(demoT * 1.8) + 1) * 0.5;
        lArm.rotation.z = 0.4 + sw * 1.5;
        rArm.rotation.z = -0.4 - sw * 1.5;
        lArm.rotation.x = -0.3;
        rArm.rotation.x = -0.3;
        head.rotation.x = -sw * 0.16;
      } else if (a === 'sit_to_stand') {
        const bend = (Math.sin(demoT * 1.15) + 1) * 0.5;
        body.position.y = -bend * 0.27;
        body.rotation.x = bend * 0.16;
        lLeg.rotation.x = -bend * 0.48;
        rLeg.rotation.x = -bend * 0.48;
        lArm.rotation.x = -bend * 0.72;
        rArm.rotation.x = -bend * 0.72;
        lArm.rotation.z = 0.24;
        rArm.rotation.z = -0.24;
        cloak.rotation.x = 0.18 + bend * 0.2;
      } else if (a === 'seated_knee_extension') {
        const extend = Math.max(0, Math.sin(demoT * 1.25));
        const alternate = Math.max(0, Math.sin(demoT * 1.25 + Math.PI));
        lLeg.rotation.x = -0.08 - extend * 0.5;
        rLeg.rotation.x = -0.08 - alternate * 0.5;
        body.position.y = -0.02;
        lArm.rotation.z = 0.12;
        rArm.rotation.z = -0.12;
      } else if (a === 'seated_marching') {
        const lift = Math.sin(demoT * 2.2);
        lLeg.rotation.x = Math.max(0, lift) * 0.42;
        rLeg.rotation.x = Math.max(0, -lift) * 0.42;
        lArm.rotation.x = -lift * 0.24;
        rArm.rotation.x = lift * 0.24;
      } else if (a === 'seated_arm_raise') {
        const reach = (Math.sin(demoT * 1.05) + 1) * 0.5;
        lArm.rotation.z = 0.18 + reach * 1.1;
        rArm.rotation.z = -0.18 - reach * 1.1;
        lArm.rotation.x = -0.18;
        rArm.rotation.x = -0.18;
        body.position.y = Math.sin(demoT * 1.05) * 0.015;
      } else if (a === 'seated_press') {
        const press = (Math.sin(demoT * 1.05) + 1) * 0.5;
        body.position.y = -0.12;
        lLeg.rotation.x = 0.42;
        rLeg.rotation.x = 0.42;
        lArm.rotation.x = -0.82 + press * 0.12;
        rArm.rotation.x = -0.82 + press * 0.12;
        lArm.rotation.z = 0.34;
        rArm.rotation.z = -0.34;
        head.rotation.x = -0.04;
      } else if (a === 'wall_press' || a === 'interact') {
        const press = (Math.sin(demoT * 1.15) + 1) * 0.5;
        rArm.rotation.x = -0.28 - press * 0.82;
        lArm.rotation.x = -0.28 - press * 0.82;
        rArm.rotation.z = -0.24;
        lArm.rotation.z = 0.24;
        body.rotation.x = 0.06 + press * 0.11;
        cloak.rotation.x = 0.16 + press * 0.08;
      }
    }

    // 3. Orbiting NOVA crystalline companion
    const nova = novaRef.current;
    if (nova) {
      const mood = playerBus.novaMood;
      const orbitSpeed = mood === 'listening' ? 3.2 : mood === 'thinking' ? 2.4 : 0.75;
      const pulse = mood === 'speaking' ? 1 + Math.sin(t * 14) * 0.18 : 1 + Math.sin(t * 2.8) * 0.06;
      const targetX = playerBus.x + Math.cos(t * orbitSpeed + playerBus.yaw) * 1.18;
      const targetY = playerBus.y + 1.95 + Math.sin(demoT * 2.2) * 0.18;
      const targetZ = playerBus.z + Math.sin(t * orbitSpeed + playerBus.yaw) * 1.18;
      nova.position.lerp(new THREE.Vector3(targetX, targetY, targetZ), Math.min(1, dt * 4.5));
      if (novaCoreRef.current) {
        novaCoreRef.current.rotation.y += dt * (mood === 'thinking' ? 4 : 1.4);
        novaCoreRef.current.rotation.x = Math.sin(t * 1.5) * 0.35;
        novaCoreRef.current.scale.setScalar(pulse);
      }
      if (novaRing1Ref.current) novaRing1Ref.current.rotation.z += dt * (mood === 'listening' ? 3.5 : 1.1);
      if (novaRing2Ref.current) novaRing2Ref.current.rotation.x -= dt * 1.6;
    }
  });

  const novaColor =
    variationCompanion === 'jade'
      ? '#6ee7b7'
      : variationCompanion === 'opal'
        ? '#b8c4ff'
        : '#ffd166';

  return (
    <>
      <group ref={rootRef} name="explorer">
        <group ref={bodyRef}>
          {/* Legs & boots */}
          <group ref={leftLegRef} position={[-0.14, 0.42, 0]}>
            <mesh position={[0, -0.2, 0]} castShadow>
              <capsuleGeometry args={[0.085, 0.22, 6, 8]} />
              <meshStandardMaterial color="#2a3a44" roughness={0.7} />
            </mesh>
            <mesh position={[0, -0.35, 0.04]} castShadow>
              <boxGeometry args={[0.16, 0.12, 0.24]} />
              <meshStandardMaterial color="#5b3e28" roughness={0.8} />
            </mesh>
          </group>
          <group ref={rightLegRef} position={[0.14, 0.42, 0]}>
            <mesh position={[0, -0.2, 0]} castShadow>
              <capsuleGeometry args={[0.085, 0.22, 6, 8]} />
              <meshStandardMaterial color="#2a3a44" roughness={0.7} />
            </mesh>
            <mesh position={[0, -0.35, 0.04]} castShadow>
              <boxGeometry args={[0.16, 0.12, 0.24]} />
              <meshStandardMaterial color="#5b3e28" roughness={0.8} />
            </mesh>
          </group>

          {/* Tunic torso */}
          <mesh position={[0, 0.72, 0]} castShadow>
            <cylinderGeometry args={[0.2, 0.27, 0.62, 10]} />
            <meshStandardMaterial color="#23484e" roughness={0.62} />
          </mesh>
          {/* Gold belt & buckle */}
          <mesh position={[0, 0.56, 0]}>
            <cylinderGeometry args={[0.255, 0.255, 0.09, 10]} />
            <meshStandardMaterial color="#5a3b24" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.56, 0.24]}>
            <boxGeometry args={[0.11, 0.1, 0.05]} />
            <meshStandardMaterial color="#f5c66c" metalness={0.7} roughness={0.25} />
          </mesh>

          {/* Shoulder mantle / cloak collar */}
          <mesh position={[0, 0.98, 0]} castShadow>
            <cylinderGeometry args={[0.26, 0.34, 0.18, 12]} />
            <meshStandardMaterial color={profileColor} roughness={0.55} />
          </mesh>

          {/* Flowing traveler cloak */}
          <mesh ref={cloakRef} position={[0, 0.74, -0.18]} rotation={[0.18, 0, 0]} castShadow>
            <coneGeometry args={[0.42, 0.88, 10, 1, true, Math.PI * 0.55, Math.PI * 0.9]} />
            <meshStandardMaterial color={profileColor} side={THREE.DoubleSide} roughness={0.6} />
          </mesh>

          {/* Trailing scarf tail */}
          <mesh ref={scarfRef} position={[0.06, 0.98, -0.22]} rotation={[0.3, 0, 0]}>
            <boxGeometry args={[0.14, 0.54, 0.04]} />
            <meshStandardMaterial color="#f8e3b0" roughness={0.65} />
          </mesh>

          {/* Adventurer backpack + bedroll + compass gem */}
          <group position={[0, 0.76, -0.22]}>
            <mesh castShadow>
              <boxGeometry args={[0.32, 0.36, 0.18]} />
              <meshStandardMaterial color="#6a462d" roughness={0.75} />
            </mesh>
            <mesh position={[0, 0.22, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.075, 0.075, 0.38, 10]} />
              <meshStandardMaterial color="#d8c398" roughness={0.85} />
            </mesh>
            <mesh position={[0, 0.02, -0.11]}>
              <octahedronGeometry args={[0.075]} />
              <meshStandardMaterial color="#62ffd4" emissive="#62ffd4" emissiveIntensity={1.6} />
            </mesh>
          </group>

          {/* Arms */}
          <group ref={leftArmRef} position={[-0.29, 0.94, 0]}>
            <mesh position={[0, -0.2, 0]} castShadow>
              <capsuleGeometry args={[0.07, 0.26, 6, 8]} />
              <meshStandardMaterial color={profileColor} roughness={0.6} />
            </mesh>
            <mesh position={[0, -0.37, 0]}>
              <sphereGeometry args={[0.075, 8, 8]} />
              <meshStandardMaterial color="#ecc49c" roughness={0.65} />
            </mesh>
          </group>
          <group ref={rightArmRef} position={[0.29, 0.94, 0]}>
            <mesh position={[0, -0.2, 0]} castShadow>
              <capsuleGeometry args={[0.07, 0.26, 6, 8]} />
              <meshStandardMaterial color={profileColor} roughness={0.6} />
            </mesh>
            <mesh position={[0, -0.37, 0]}>
              <sphereGeometry args={[0.075, 8, 8]} />
              <meshStandardMaterial color="#ecc49c" roughness={0.65} />
            </mesh>
          </group>

          {/* Head + Hair + Explorer Hood Band + Eyes */}
          <group ref={headRef} position={[0, 1.24, 0]}>
            <mesh castShadow>
              <sphereGeometry args={[0.24, 16, 14]} />
              <meshStandardMaterial color="#ecc49c" roughness={0.58} />
            </mesh>
            {/* Stylized hair cap */}
            <mesh position={[0, 0.06, -0.03]} castShadow>
              <sphereGeometry args={[0.255, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
              <meshStandardMaterial color="#2b3842" roughness={0.75} />
            </mesh>
            {/* Hair bangs / crest */}
            <mesh position={[0, 0.22, 0.14]} rotation={[0.45, 0, 0]}>
              <coneGeometry args={[0.1, 0.2, 6]} />
              <meshStandardMaterial color="#2b3842" roughness={0.75} />
            </mesh>
            {/* Golden explorer headband */}
            <mesh position={[0, 0.07, 0]} rotation={[0.12, 0, 0]}>
              <torusGeometry args={[0.238, 0.025, 8, 20]} />
              <meshStandardMaterial color="#f5c66c" metalness={0.6} roughness={0.3} />
            </mesh>
            {/* Expressive eyes */}
            <mesh position={[-0.085, 0.0, 0.215]}>
              <sphereGeometry args={[0.034, 8, 8]} />
              <meshStandardMaterial color="#13252a" />
            </mesh>
            <mesh position={[0.085, 0.0, 0.215]}>
              <sphereGeometry args={[0.034, 8, 8]} />
              <meshStandardMaterial color="#13252a" />
            </mesh>
            <mesh position={[-0.075, 0.015, 0.242]}>
              <sphereGeometry args={[0.012, 6, 6]} />
              <meshBasicMaterial color="#ffffff" />
            </mesh>
            <mesh position={[0.095, 0.015, 0.242]}>
              <sphereGeometry args={[0.012, 6, 6]} />
              <meshBasicMaterial color="#ffffff" />
            </mesh>
          </group>
        </group>
      </group>

      {/* Soft grounded shadow disc */}
      <mesh ref={shadowRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <circleGeometry args={[0.46, 18]} />
        <meshBasicMaterial color="#091d20" transparent opacity={0.32} depthWrite={false} />
      </mesh>

      {/* NOVA floating crystal star companion */}
      <group ref={novaRef} position={[-4.8, 2.0, 2.6]}>
        <mesh ref={novaCoreRef}>
          <octahedronGeometry args={[0.19, 0]} />
          <meshStandardMaterial
            color={novaColor}
            emissive={novaColor}
            emissiveIntensity={2.0}
            roughness={0.15}
            metalness={0.2}
          />
        </mesh>
        <mesh ref={novaRing1Ref}>
          <torusGeometry args={[0.31, 0.018, 8, 28]} />
          <meshBasicMaterial color="#fff3c4" transparent opacity={0.8} />
        </mesh>
        <mesh ref={novaRing2Ref} rotation={[Math.PI / 3, 0, 0]}>
          <torusGeometry args={[0.38, 0.011, 6, 28]} />
          <meshBasicMaterial color="#67e8f9" transparent opacity={0.55} />
        </mesh>
        <pointLight color={novaColor} intensity={1.8} distance={5.5} decay={2} />
      </group>
    </>
  );
}
