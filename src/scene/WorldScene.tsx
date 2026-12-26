import React, { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { playerBus, triggerCameraCue } from '../game/playerBus';
import { useGameStore } from '../state/gameStore';
import Adventurer from './Adventurer';
import CameraRig from './CameraRig';
import { getWorldTextures } from './textures';
import {
  BEACON_POS,
  BONUS_SHARDS,
  CRYSTAL_ISLAND,
  CRYSTAL_SHRINE_POS,
  DISTANT_ISLANDS,
  LANTERNS,
  MAIN_ISLAND,
  MAIN_TREES,
  OVERLOOK_ISLETS,
} from './worldLayout';

function seeded(seed: number) {
  let s = seed % 2147483647;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Smooth custom gradient sky dome transitioning from misty dawn twilight to radiant sunlit sky */
function SkyDome() {
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const skyVariation = useGameStore((s) => s.preview?.variation?.sky);

  const uniforms = useMemo(
    () => ({
      uTopColor: { value: new THREE.Color('#1d4b6e') },
      uMidColor: { value: new THREE.Color('#4f9db8') },
      uHorizonColor: { value: new THREE.Color('#f4c892') },
      uSunDir: { value: new THREE.Vector3(-0.45, 0.36, -0.82).normalize() },
      uRestore: { value: 0 },
    }),
    [],
  );

  useFrame(() => {
    if (!matRef.current) return;
    const r = playerBus.restorationVisual;
    matRef.current.uniforms.uRestore.value = r;
    if (skyVariation === 'twilight') {
      matRef.current.uniforms.uTopColor.value.set('#1f2247');
      matRef.current.uniforms.uMidColor.value.set('#4c5182');
      matRef.current.uniforms.uHorizonColor.value.set('#d5958a');
    } else if (skyVariation === 'dawn') {
      matRef.current.uniforms.uTopColor.value.set('#2c527a');
      matRef.current.uniforms.uMidColor.value.set('#7fa8c4');
      matRef.current.uniforms.uHorizonColor.value.set('#ffd29d');
    } else {
      // Dynamic Dawn Atoll transition: misty teal-blue → luminous cerulean-gold
      matRef.current.uniforms.uTopColor.value.set('#1f4868').lerp(new THREE.Color('#2c7fc8'), r);
      matRef.current.uniforms.uMidColor.value.set('#4c859e').lerp(new THREE.Color('#7ccce8'), r);
      matRef.current.uniforms.uHorizonColor.value.set('#9cb8c2').lerp(new THREE.Color('#d8eef5'), r);
    }
  });

  return (
    <mesh scale={[140, 140, 140]}>
      <sphereGeometry args={[1, 32, 24]} />
      <shaderMaterial
        ref={matRef}
        side={THREE.BackSide}
        depthWrite={false}
        uniforms={uniforms}
        vertexShader={`
          varying vec3 vWorldDir;
          void main() {
            vWorldDir = normalize(position);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `}
        fragmentShader={`
          uniform vec3 uTopColor;
          uniform vec3 uMidColor;
          uniform vec3 uHorizonColor;
          uniform vec3 uSunDir;
          uniform float uRestore;
          varying vec3 vWorldDir;
          void main() {
            float h = clamp(vWorldDir.y * 0.5 + 0.5, 0.0, 1.0);
            vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.32, 0.62, h));
            col = mix(col, uTopColor, smoothstep(0.58, 0.96, h));
            float sunDot = max(dot(normalize(vWorldDir), uSunDir), 0.0);
            float halo = pow(sunDot, 10.0) * (0.28 + 0.25 * uRestore);
            float disc = smoothstep(0.9965, 0.9994, sunDot) * 0.9;
            col += vec3(1.0, 0.91, 0.72) * halo + vec3(1.0, 0.97, 0.88) * disc;
            gl_FragColor = vec4(col, 1.0);
          }
        `}
      />
    </mesh>
  );
}

/** Sculpted layered floating island with mossy rim, stratified rock underside, and levitation crystal */
function SculptedIsland({
  x,
  y,
  z,
  radius,
  depth,
  seedVal = 1,
  withCrystal = true,
  withWaterfall = false,
}: {
  x: number;
  y: number;
  z: number;
  radius: number;
  depth: number;
  seedVal?: number;
  withCrystal?: boolean;
  withWaterfall?: boolean;
}) {
  const tex = getWorldTextures();

  const { rockGeo, rimGeo, topGeo } = useMemo(() => {
    const rand = seeded(seedVal * 97);
    // Tapered sculpted rocky underside
    const rGeo = new THREE.ConeGeometry(radius * 0.98, depth, 14, 5);
    rGeo.rotateX(Math.PI);
    const pos = rGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const n = Math.sin(vx * 0.9 + seedVal) * Math.cos(vz * 0.85 + vy * 0.5) * 0.16;
      const radialFactor = 1 + n + (rand() - 0.5) * 0.08;
      if (vy < depth * 0.45 && vy > -depth * 0.45) {
        pos.setX(i, vx * radialFactor);
        pos.setZ(i, vz * radialFactor);
      }
      if (vy < -depth * 0.4) {
        pos.setY(i, vy - rand() * 0.45);
      }
    }
    rGeo.computeVertexNormals();

    // Mossy stone cliff rim
    const rmGeo = new THREE.CylinderGeometry(radius * 1.01, radius * 0.96, 0.58, 18, 1);
    const rmp = rmGeo.attributes.position;
    for (let i = 0; i < rmp.count; i++) {
      const vx = rmp.getX(i);
      const vz = rmp.getZ(i);
      const w = 1 + Math.sin(Math.atan2(vz, vx) * 5 + seedVal) * 0.04;
      rmp.setX(i, vx * w);
      rmp.setZ(i, vz * w);
    }
    rmGeo.computeVertexNormals();

    // Slightly domed grassy plateau
    const tGeo = new THREE.CylinderGeometry(radius * 0.99, radius * 1.01, 0.34, 22, 2);
    const tp = tGeo.attributes.position;
    for (let i = 0; i < tp.count; i++) {
      const vx = tp.getX(i);
      const vy = tp.getY(i);
      const vz = tp.getZ(i);
      if (vy > 0) {
        const d = Math.hypot(vx, vz) / radius;
        tp.setY(i, vy + Math.max(0, (1 - d * d) * 0.24));
      }
      const w = 1 + Math.sin(Math.atan2(vz, vx) * 5 + seedVal) * 0.035;
      tp.setX(i, vx * w);
      tp.setZ(i, vz * w);
    }
    tGeo.computeVertexNormals();

    return { rockGeo: rGeo, rimGeo: rmGeo, topGeo: tGeo };
  }, [radius, depth, seedVal]);

  useEffect(() => {
    return () => {
      rockGeo.dispose();
      rimGeo.dispose();
      topGeo.dispose();
    };
  }, [rockGeo, rimGeo, topGeo]);

  const grassMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const levRef = useRef<THREE.Mesh>(null);
  const wfRef = useRef<THREE.MeshBasicMaterial>(null);

  useFrame(({ clock }, dt) => {
    const r = playerBus.restorationVisual;
    if (grassMatRef.current) {
      grassMatRef.current.color.set('#559474').lerp(new THREE.Color('#66c478'), r);
    }
    if (levRef.current) {
      levRef.current.rotation.y += dt * 0.6;
      levRef.current.position.y = -depth - 0.5 + Math.sin(clock.elapsedTime * 1.6 + seedVal) * 0.14;
    }
    if (wfRef.current?.map) {
      wfRef.current.map.offset.y = -(clock.elapsedTime * 0.85) % 1;
    }
  });

  return (
    <group position={[x, y, z]}>
      {/* Stratified tapered rock underside */}
      <mesh geometry={rockGeo} position={[0, -depth * 0.5 - 0.28, 0]} castShadow receiveShadow>
        <meshStandardMaterial map={tex.rock} roughness={0.88} color="#c4bfb2" />
      </mesh>
      {/* Mossy rim */}
      <mesh geometry={rimGeo} position={[0, -0.32, 0]} castShadow receiveShadow>
        <meshStandardMaterial map={tex.rock} roughness={0.82} color="#b2beb0" />
      </mesh>
      {/* Grassy domed plateau */}
      <mesh geometry={topGeo} position={[0, -0.05, 0]} receiveShadow>
        <meshStandardMaterial ref={grassMatRef} map={tex.grass} roughness={0.86} color="#5eb276" />
      </mesh>
      {/* Underside glowing levitation crystal */}
      {withCrystal && (
        <mesh ref={levRef} position={[0, -depth - 0.5, 0]} scale={[0.45, 1.05, 0.45]}>
          <octahedronGeometry args={[1, 0]} />
          <meshStandardMaterial color="#70f5e8" emissive="#42e8dc" emissiveIntensity={1.5} roughness={0.2} />
        </mesh>
      )}
      {/* Animated cascading waterfall ribbon */}
      {withWaterfall && (
        <group position={[radius * 0.42, -0.1, radius * 0.78]} rotation={[0, 0.48, 0]}>
          <mesh position={[0, -4.6, 0]}>
            <planeGeometry args={[1.65, 9.2]} />
            <meshBasicMaterial
              ref={wfRef}
              map={tex.waterfall}
              transparent
              opacity={0.78}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
          {/* Foam crest */}
          <mesh position={[0, -0.05, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.92, 12]} />
            <meshBasicMaterial color="#e4fcff" transparent opacity={0.62} />
          </mesh>
          {/* Mist puff below */}
          <mesh position={[0, -8.8, 0.4]}>
            <sphereGeometry args={[1.8, 12, 10]} />
            <meshBasicMaterial color="#e6f9ff" transparent opacity={0.28} depthWrite={false} />
          </mesh>
        </group>
      )}
    </group>
  );
}

/** Stylized lush canopy tree with curved trunk and layered foliage puffs */
function CanopyTree({ pos, scale, tint, index }: { pos: [number, number, number]; scale: number; tint: string; index: number }) {
  const crownRef = useRef<THREE.Group>(null);
  const mat1 = useRef<THREE.MeshStandardMaterial>(null);
  const mat2 = useRef<THREE.MeshStandardMaterial>(null);

  useFrame(({ clock }) => {
    const r = playerBus.restorationVisual;
    if (crownRef.current) {
      crownRef.current.rotation.z = Math.sin(clock.elapsedTime * 1.15 + index * 1.7) * 0.032;
      crownRef.current.rotation.x = Math.cos(clock.elapsedTime * 0.9 + index) * 0.02;
    }
    if (mat1.current) mat1.current.color.set(tint).lerp(new THREE.Color('#64cc82'), r * 0.4);
    if (mat2.current) mat2.current.color.set('#7fd48c').lerp(new THREE.Color('#a4ee8c'), r * 0.5);
  });

  return (
    <group position={pos} scale={scale}>
      {/* Slightly tilted tapered trunk */}
      <mesh position={[0, 0.72, 0]} rotation={[0.04, index, 0.06]} castShadow>
        <cylinderGeometry args={[0.11, 0.24, 1.55, 7]} />
        <meshStandardMaterial color="#6e5038" roughness={0.9} />
      </mesh>
      {/* Root flares */}
      <mesh position={[0.16, 0.14, 0.1]} rotation={[0.4, 0.4, -0.5]}>
        <coneGeometry args={[0.1, 0.35, 5]} />
        <meshStandardMaterial color="#5d422d" roughness={0.92} />
      </mesh>
      {/* Layered sunlit foliage clusters */}
      <group ref={crownRef} position={[0, 1.65, 0]}>
        <mesh position={[0, 0.15, 0]} castShadow receiveShadow>
          <dodecahedronGeometry args={[0.88, 1]} />
          <meshStandardMaterial ref={mat1} color={tint} roughness={0.78} />
        </mesh>
        <mesh position={[-0.48, -0.08, 0.28]} castShadow>
          <dodecahedronGeometry args={[0.56, 1]} />
          <meshStandardMaterial color={tint} roughness={0.8} />
        </mesh>
        <mesh position={[0.5, 0.05, -0.22]} castShadow>
          <dodecahedronGeometry args={[0.6, 1]} />
          <meshStandardMaterial color={tint} roughness={0.8} />
        </mesh>
        <mesh position={[0.12, 0.65, 0.1]} castShadow>
          <dodecahedronGeometry args={[0.58, 1]} />
          <meshStandardMaterial ref={mat2} color="#7fd48c" roughness={0.75} />
        </mesh>
      </group>
    </group>
  );
}

/** Instanced grass tufts & wildflowers respecting graphics density preset */
function Meadows({ enabled }: { enabled: boolean }) {
  const grassRef = useRef<THREE.InstancedMesh>(null);
  const flowerRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const { grassData, flowerData } = useMemo(() => {
    const rand = seeded(777);
    const g: Array<[number, number, number, number, number]> = [];
    const f: Array<[number, number, number, string]> = [];
    const flowerColors = ['#fff2a8', '#ff9ec4', '#8ce9ff', '#ffd07d', '#ffffff'];

    const populate = (cx: number, cy: number, cz: number, rad: number, count: number, avoidCenter?: [number, number, number]) => {
      for (let i = 0; i < count; i++) {
        const a = rand() * Math.PI * 2;
        const dist = Math.sqrt(rand()) * (rad - 0.7);
        const px = cx + Math.cos(a) * dist;
        const pz = cz + Math.sin(a) * dist;
        if (avoidCenter && Math.hypot(px - avoidCenter[0], pz - avoidCenter[1]) < avoidCenter[2]) continue;
        const py = cy + Math.max(0, (1 - (dist / rad) ** 2) * 0.22);
        g.push([px, py, pz, rand() * Math.PI * 2, 0.75 + rand() * 0.7]);
        if (rand() > 0.76) {
          f.push([px + 0.1, py + 0.18, pz, flowerColors[Math.floor(rand() * flowerColors.length)]]);
        }
      }
    };

    populate(MAIN_ISLAND.x, MAIN_ISLAND.y, MAIN_ISLAND.z, MAIN_ISLAND.radius, 220, [BEACON_POS[0], BEACON_POS[2], 3.0]);
    populate(CRYSTAL_ISLAND.x, CRYSTAL_ISLAND.y, CRYSTAL_ISLAND.z, CRYSTAL_ISLAND.radius, 120, [CRYSTAL_SHRINE_POS[0], CRYSTAL_SHRINE_POS[2], 2.2]);
    return { grassData: g, flowerData: f };
  }, []);

  useEffect(() => {
    if (!enabled) return;
    if (grassRef.current) {
      grassData.forEach(([x, y, z, rot, s], i) => {
        dummy.position.set(x, y + 0.18 * s, z);
        dummy.rotation.set(0, rot, 0);
        dummy.scale.set(s, s, s);
        dummy.updateMatrix();
        grassRef.current!.setMatrixAt(i, dummy.matrix);
      });
      grassRef.current.instanceMatrix.needsUpdate = true;
    }
    if (flowerRef.current) {
      const col = new THREE.Color();
      flowerData.forEach(([x, y, z, hex], i) => {
        dummy.position.set(x, y, z);
        dummy.rotation.set(0, i, 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        flowerRef.current!.setMatrixAt(i, dummy.matrix);
        col.set(hex);
        flowerRef.current!.setColorAt(i, col);
      });
      flowerRef.current.instanceMatrix.needsUpdate = true;
      if (flowerRef.current.instanceColor) flowerRef.current.instanceColor.needsUpdate = true;
    }
  }, [enabled, grassData, flowerData, dummy]);

  if (!enabled) return null;

  return (
    <group>
      <instancedMesh ref={grassRef} args={[undefined, undefined, grassData.length]}>
        <coneGeometry args={[0.09, 0.42, 4]} />
        <meshStandardMaterial color="#5ab872" roughness={0.85} />
      </instancedMesh>
      <instancedMesh ref={flowerRef} args={[undefined, undefined, flowerData.length]}>
        <dodecahedronGeometry args={[0.1, 0]} />
        <meshBasicMaterial />
      </instancedMesh>
    </group>
  );
}

/** Grand Ancient Beacon Sanctuary at the heart of Dawn Atoll */
function AncientBeacon({ highlight = false }: { highlight?: boolean }) {
  const tex = getWorldTextures();
  const coreRef = useRef<THREE.Mesh>(null);
  const ring1Ref = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);
  const beamRef = useRef<THREE.Mesh>(null);
  const runeRef = useRef<THREE.MeshBasicMaterial>(null);
  const lightRef = useRef<THREE.PointLight>(null);

  const step = useGameStore((s) => (s.preview || s.world).step);

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    const awake = step >= 1 ? 0.45 : 0.0;
    const restored = playerBus.restorationVisual;
    const energy = Math.max(awake, restored, playerBus.beaconCharge);
    const pulse = highlight ? 1 + Math.sin(t * 7) * 0.35 : 1;

    if (coreRef.current) {
      coreRef.current.rotation.y += dt * (0.4 + energy * 1.4);
      coreRef.current.position.y = 2.65 + Math.sin(t * 2.1) * 0.14;
      const mat = coreRef.current.material as THREE.MeshStandardMaterial;
      mat.color.set('#5a7578').lerp(new THREE.Color('#7affea'), energy);
      mat.emissive.set('#223c42').lerp(new THREE.Color('#3cf7d9'), energy);
      mat.emissiveIntensity = (0.25 + energy * 2.2) * pulse;
    }
    if (ring1Ref.current) {
      ring1Ref.current.rotation.z += dt * (0.25 + energy * 1.1);
      ring1Ref.current.rotation.x = Math.sin(t * 0.7) * 0.3;
    }
    if (ring2Ref.current) {
      ring2Ref.current.rotation.y -= dt * (0.35 + energy * 1.3);
      ring2Ref.current.rotation.z = Math.cos(t * 0.6) * 0.4;
    }
    if (beamRef.current) {
      beamRef.current.visible = energy > 0.25;
      const mat = beamRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = THREE.MathUtils.clamp((energy - 0.2) * 0.48, 0, 0.42) * (0.9 + Math.sin(t * 3) * 0.1);
      const scaleW = 0.55 + restored * 0.7;
      beamRef.current.scale.set(scaleW, 1, scaleW);
    }
    if (runeRef.current) {
      runeRef.current.color.set('#4c7575').lerp(new THREE.Color('#ffe088'), energy);
      runeRef.current.opacity = 0.3 + energy * 0.65;
    }
    if (lightRef.current) {
      lightRef.current.intensity = 0.4 + energy * 4.5;
    }
  });

  return (
    <group position={[BEACON_POS[0], 0, BEACON_POS[2]]}>
      {/* Two-tier stepped stone dais */}
      <mesh position={[0, 0.18, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[3.0, 3.25, 0.36, 12]} />
        <meshStandardMaterial map={tex.stone} color="#cfc6af" roughness={0.82} />
      </mesh>
      <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[2.18, 2.38, 0.24, 12]} />
        <meshStandardMaterial map={tex.stone} color="#dfd7c0" roughness={0.78} />
      </mesh>
      {/* Glowing carved rune ring on dais */}
      <mesh position={[0, 0.56, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.45, 1.72, 32]} />
        <meshBasicMaterial ref={runeRef} color="#ffe088" transparent opacity={0.4} side={THREE.DoubleSide} />
      </mesh>
      {/* Pedestal */}
      <mesh position={[0, 1.12, 0]} castShadow>
        <cylinderGeometry args={[0.56, 0.76, 1.18, 8]} />
        <meshStandardMaterial map={tex.stone} color="#c5bba2" roughness={0.78} />
      </mesh>
      {/* Three ancient stone temple pillars with capitals */}
      {[
        [-1.75, 0],
        [1.75, 0],
        [0, -1.75],
      ].map(([px, pz], idx) => (
        <group key={idx} position={[px, 0.55, pz]}>
          <mesh position={[0, 1.65, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.24, 0.3, 3.3, 8]} />
            <meshStandardMaterial map={tex.stone} color="#bfb59d" roughness={0.82} />
          </mesh>
          <mesh position={[0, 3.35, 0]} castShadow>
            <boxGeometry args={[0.78, 0.24, 0.78]} />
            <meshStandardMaterial color="#e0d6be" roughness={0.76} />
          </mesh>
          <mesh position={[0, 0.14, 0]}>
            <boxGeometry args={[0.78, 0.28, 0.78]} />
            <meshStandardMaterial color="#a89e88" roughness={0.85} />
          </mesh>
        </group>
      ))}
      {/* Floating ornate crown ring overhead */}
      <mesh position={[0, 4.15, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[1.9, 0.18, 8, 24]} />
        <meshStandardMaterial color="#d8cea8" metalness={0.2} roughness={0.65} />
      </mesh>
      {/* Central beacon core crystal */}
      <mesh ref={coreRef} position={[0, 2.65, 0]} scale={[0.55, 1.05, 0.55]}>
        <octahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color="#7affea" emissive="#3cf7d9" emissiveIntensity={1.2} roughness={0.18} />
      </mesh>
      {/* Rotating golden astrolabe rings */}
      <mesh ref={ring1Ref} position={[0, 2.65, 0]}>
        <torusGeometry args={[1.15, 0.045, 8, 36]} />
        <meshStandardMaterial color="#f6ca6e" metalness={0.75} roughness={0.25} emissive="#a86d14" emissiveIntensity={0.35} />
      </mesh>
      <mesh ref={ring2Ref} position={[0, 2.65, 0]}>
        <torusGeometry args={[1.42, 0.032, 8, 36]} />
        <meshStandardMaterial color="#ffe49e" metalness={0.65} roughness={0.3} />
      </mesh>
      {/* Towering skyward beacon beam (translucent ethereal cyan-gold aura) */}
      <mesh ref={beamRef} position={[0, 17, 0]} visible={false}>
        <cylinderGeometry args={[0.26, 0.72, 32, 16, 1, true]} />
        <meshBasicMaterial color="#7affea" transparent opacity={0.22} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      <pointLight ref={lightRef} position={[0, 2.8, 0]} color="#78fff0" intensity={1.5} distance={16} decay={2} />
    </group>
  );
}

/** Animated reconstructing bridge spanning from Starting Island to Crystal Sanctum */
function ReconstructingBridge({ highlight = false }: { highlight?: boolean }) {
  const tex = getWorldTextures();
  const count = 13;
  const plankRefs = useRef<Array<THREE.Group | null>>([]);
  const railLeftRef = useRef<THREE.Mesh>(null);
  const railRightRef = useRef<THREE.Mesh>(null);
  const step = useGameStore((s) => (s.preview || s.world).step);

  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const target = step >= 2 ? 1 : playerBus.bridgeCharge;
    playerBus.bridgeVisual = THREE.MathUtils.lerp(playerBus.bridgeVisual, target, Math.min(1, dt * 1.45));
    const p = playerBus.bridgeVisual;
    const pulse = highlight ? 1 + Math.sin(clock.elapsedTime * 7) * 0.15 : 1;

    for (let i = 0; i < count; i++) {
      const grp = plankRefs.current[i];
      if (!grp) continue;
      const t = i / (count - 1);
      const bx = 1.9 + t * 4.85;
      const bz = 0.14 * (1 - t) + -0.1 * t;
      const archY = 0.16 * (1 - t) + 0.34 * t + Math.sin(t * Math.PI) * 0.28;

      if (i <= 2) {
        // First 3 slabs always visible as the broken stub
        grp.position.set(bx, archY, bz);
        grp.rotation.set(0, -0.05, 0);
        grp.scale.setScalar(1);
      } else {
        // Dramatic cascading fly-up reconstruction animation!
        const delay = (i - 2) * 0.065;
        const local = THREE.MathUtils.clamp((p - delay) / 0.38, 0, 1);
        const eased = 1 - Math.pow(1 - local, 3);
        const dropOffset = (1 - eased) * -5.2;
        const tilt = (1 - eased) * Math.sin(i * 1.7 + clock.elapsedTime) * 0.65;
        grp.position.set(bx, archY + dropOffset, bz);
        grp.rotation.set(tilt * 0.4, -0.05 + tilt * 0.3, tilt * 0.5);
        grp.scale.setScalar((0.3 + eased * 0.7) * pulse);
        grp.visible = local > 0.01;
      }
    }

    if (railLeftRef.current && railRightRef.current) {
      const vis = p > 0.32;
      railLeftRef.current.visible = vis;
      railRightRef.current.visible = vis;
      const op = THREE.MathUtils.clamp((p - 0.32) * 1.4, 0, 0.9);
      (railLeftRef.current.material as THREE.MeshStandardMaterial).opacity = op;
      (railRightRef.current.material as THREE.MeshStandardMaterial).opacity = op;
    }
  });

  return (
    <group>
      {Array.from({ length: count }).map((_, i) => (
        <group
          key={i}
          ref={(el) => {
            plankRefs.current[i] = el;
          }}
        >
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.38, 0.16, 2.55]} />
            <meshStandardMaterial
              map={tex.wood}
              color={i % 3 === 0 ? '#cdb082' : '#b28e5c'}
              roughness={0.78}
            />
          </mesh>
          {/* Glowing gold side trim posts */}
          {(i === 0 || i === 3 || i === 6 || i === 9 || i === 12) && (
            <>
              <mesh position={[0, 0.52, -1.24]} castShadow>
                <cylinderGeometry args={[0.07, 0.09, 1.05, 6]} />
                <meshStandardMaterial color="#d2c7ab" roughness={0.78} />
              </mesh>
              <mesh position={[0, 0.52, 1.24]} castShadow>
                <cylinderGeometry args={[0.07, 0.09, 1.05, 6]} />
                <meshStandardMaterial color="#d2c7ab" roughness={0.78} />
              </mesh>
              <mesh position={[0, 1.1, -1.24]}>
                <octahedronGeometry args={[0.09]} />
                <meshStandardMaterial color="#ffd570" emissive="#ffb830" emissiveIntensity={1.6} />
              </mesh>
              <mesh position={[0, 1.1, 1.24]}>
                <octahedronGeometry args={[0.09]} />
                <meshStandardMaterial color="#ffd570" emissive="#ffb830" emissiveIntensity={1.6} />
              </mesh>
            </>
          )}
        </group>
      ))}
      {/* Glowing energy balustrade ropes */}
      <mesh ref={railLeftRef} position={[4.3, 1.2, -1.24]} rotation={[0, 0.05, Math.PI / 2]}>
        <cylinderGeometry args={[0.032, 0.032, 4.9, 6]} />
        <meshStandardMaterial color="#ffe29a" emissive="#f5b841" emissiveIntensity={1.3} transparent opacity={0.85} />
      </mesh>
      <mesh ref={railRightRef} position={[4.3, 1.2, 1.24]} rotation={[0, 0.05, Math.PI / 2]}>
        <cylinderGeometry args={[0.032, 0.032, 4.9, 6]} />
        <meshStandardMaterial color="#ffe29a" emissive="#f5b841" emissiveIntensity={1.3} transparent opacity={0.85} />
      </mesh>
    </group>
  );
}

/** Eastern Crystal Sanctum Shrine holding the Sky Crystal */
function CrystalShrine({ highlight = false }: { highlight?: boolean }) {
  const tex = getWorldTextures();
  const gemRef = useRef<THREE.Mesh>(null);
  const haloRef = useRef<THREE.Mesh>(null);
  const step = useGameStore((s) => (s.preview || s.world).step);
  const collected = step >= 3;

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    const pulse = highlight ? 1 + Math.sin(t * 7) * 0.35 : 1;
    if (gemRef.current) {
      gemRef.current.visible = !collected;
      gemRef.current.rotation.y += dt * 0.9;
      gemRef.current.position.y = 2.05 + Math.sin(t * 2.1) * 0.22;
      const mat = gemRef.current.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = (1.2 + playerBus.crystalCharge * 2.2 + pulse) * 0.55;
    }
    if (haloRef.current) {
      haloRef.current.visible = !collected;
      haloRef.current.rotation.z -= dt * 0.7;
    }
  });

  return (
    <group position={[CRYSTAL_SHRINE_POS[0], 0.35, CRYSTAL_SHRINE_POS[2]]}>
      <mesh position={[0, 0.18, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[2.1, 2.35, 0.36, 10]} />
        <meshStandardMaterial map={tex.stone} color="#d6ceb6" roughness={0.78} />
      </mesh>
      <mesh position={[0, 0.72, 0]} castShadow>
        <cylinderGeometry args={[0.52, 0.78, 0.86, 8]} />
        <meshStandardMaterial map={tex.stone} color="#e2dac2" roughness={0.75} />
      </mesh>
      {/* Standing ancient monolith ring */}
      {[0, 1, 2, 3, 4].map((i) => {
        const a = (i / 5) * Math.PI * 2 + 0.3;
        return (
          <mesh key={i} position={[Math.cos(a) * 1.9, 0.95, Math.sin(a) * 1.9]} rotation={[0, -a, 0.08]} castShadow>
            <boxGeometry args={[0.32, 1.55 + (i % 2) * 0.35, 0.24]} />
            <meshStandardMaterial map={tex.stone} color="#b9b09a" roughness={0.85} />
          </mesh>
        );
      })}
      {/* Hovering Sky Crystal */}
      <mesh ref={gemRef} position={[0, 2.05, 0]} scale={[0.56, 1.15, 0.56]}>
        <octahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color="#8affea" emissive="#42ffd9" emissiveIntensity={2.0} roughness={0.12} metalness={0.15} />
      </mesh>
      <mesh ref={haloRef} position={[0, 2.05, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.05, 0.03, 8, 32]} />
        <meshBasicMaterial color="#b2fff0" transparent opacity={0.7} />
      </mesh>
      {!collected && <pointLight position={[0, 2.2, 0]} color="#62ffd4" intensity={3.2} distance={10} decay={2} />}
    </group>
  );
}

/** Bonus collectible Sky Wind Shards on overlook islets */
function BonusShards() {
  const collectedShards = useGameStore((s) => s.collectedShards);
  const refs = useRef<Array<THREE.Group | null>>([]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    refs.current.forEach((grp, i) => {
      if (!grp) return;
      grp.rotation.y = t * 1.5 + i;
      grp.position.y = BONUS_SHARDS[i].y + Math.sin(t * 2.4 + i) * 0.2;
    });
  });

  return (
    <>
      {BONUS_SHARDS.map((shard, i) =>
        collectedShards.includes(shard.id) ? null : (
          <group
            key={shard.id}
            ref={(el) => {
              refs.current[i] = el;
            }}
            position={[shard.x, shard.y, shard.z]}
          >
            <mesh scale={[0.32, 0.62, 0.32]}>
              <octahedronGeometry args={[1, 0]} />
              <meshStandardMaterial color="#67e8f9" emissive="#38d9f5" emissiveIntensity={2.2} roughness={0.12} />
            </mesh>
            <pointLight color="#67e8f9" intensity={1.4} distance={4.5} decay={2} />
          </group>
        ),
      )}
    </>
  );
}

/** Warm stone lanterns illuminating paths as Dawn Atoll awakens */
function StoneLanterns() {
  const mats = useRef<Array<THREE.MeshStandardMaterial | null>>([]);
  useFrame(() => {
    const r = playerBus.restorationVisual;
    mats.current.forEach((m) => {
      if (!m) return;
      m.emissiveIntensity = 0.45 + r * 2.4;
    });
  });
  return (
    <>
      {LANTERNS.map(({ pos }, i) => (
        <group key={i} position={pos}>
          <mesh position={[0, 0.45, 0]} castShadow>
            <cylinderGeometry args={[0.09, 0.14, 0.9, 6]} />
            <meshStandardMaterial color="#b2aa94" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.98, 0]}>
            <octahedronGeometry args={[0.14]} />
            <meshStandardMaterial
              ref={(el) => {
                mats.current[i] = el;
              }}
              color="#ffe6a0"
              emissive="#ffae34"
              emissiveIntensity={1.0}
            />
          </mesh>
          <mesh position={[0, 1.18, 0]} castShadow>
            <coneGeometry args={[0.28, 0.2, 6]} />
            <meshStandardMaterial color="#7b807a" roughness={0.8} />
          </mesh>
        </group>
      ))}
    </>
  );
}

/** Drifting multi-puff volumetric cloud sea below and around the floating kingdoms */
function CloudSea() {
  const groupRef = useRef<THREE.Group>(null);
  const clouds = useMemo(() => {
    const rand = seeded(909);
    return Array.from({ length: 28 }).map((_, i) => ({
      pos: [(rand() - 0.5) * 90, -10.5 - rand() * 5.5, (rand() - 0.5) * 90 - 8] as [number, number, number],
      scale: 2.2 + rand() * 3.4,
      speed: 0.22 + rand() * 0.25,
      id: i,
    }));
  }, []);

  useFrame(({ clock }, dt) => {
    if (!groupRef.current) return;
    groupRef.current.children.forEach((child, i) => {
      child.position.x += clouds[i].speed * dt;
      if (child.position.x > 48) child.position.x = -48;
      child.position.y = clouds[i].pos[1] + Math.sin(clock.elapsedTime * 0.25 + i) * 0.25;
    });
  });

  return (
    <group ref={groupRef}>
      {clouds.map((c) => (
        <group key={c.id} position={c.pos} scale={c.scale}>
          <mesh position={[0, 0, 0]}>
            <sphereGeometry args={[1.6, 10, 8]} />
            <meshStandardMaterial color="#f2f7fa" roughness={1} transparent opacity={0.82} />
          </mesh>
          <mesh position={[-1.3, -0.25, 0.3]}>
            <sphereGeometry args={[1.2, 10, 8]} />
            <meshStandardMaterial color="#e5eff6" roughness={1} transparent opacity={0.78} />
          </mesh>
          <mesh position={[1.4, -0.18, -0.2]}>
            <sphereGeometry args={[1.3, 10, 8]} />
            <meshStandardMaterial color="#eaf3f8" roughness={1} transparent opacity={0.78} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Graceful white sky-birds circling high above Dawn Atoll */
function SkyBirds() {
  const refs = useRef<Array<THREE.Group | null>>([]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    refs.current.forEach((grp, i) => {
      if (!grp) return;
      const a = t * (0.28 + i * 0.04) + i * 1.1;
      const rad = 11 + i * 2.5;
      grp.position.set(Math.cos(a) * rad + 2, 7.5 + i * 0.9 + Math.sin(t + i) * 0.6, Math.sin(a) * rad - 4);
      grp.rotation.y = -a;
      const flap = Math.sin(t * 7.5 + i * 2) * 0.42;
      if (grp.children[0]) grp.children[0].rotation.z = flap;
      if (grp.children[1]) grp.children[1].rotation.z = -flap;
    });
  });
  return (
    <>
      {[0, 1, 2, 3, 4].map((i) => (
        <group
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
        >
          <mesh position={[-0.24, 0, 0]} rotation={[0, 0, 0.2]}>
            <boxGeometry args={[0.48, 0.03, 0.16]} />
            <meshBasicMaterial color="#fffaf0" />
          </mesh>
          <mesh position={[0.24, 0, 0]} rotation={[0, 0, -0.2]}>
            <boxGeometry args={[0.48, 0.03, 0.16]} />
            <meshBasicMaterial color="#fffaf0" />
          </mesh>
        </group>
      ))}
    </>
  );
}

/** Floating magical motes & fireflies */
function SkyMotes({ enabled }: { enabled: boolean }) {
  const ref = useRef<THREE.Points>(null);
  const tex = getWorldTextures();
  const count = 180;
  const positions = useMemo(() => {
    const rand = seeded(313);
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (rand() - 0.5) * 34 + 2;
      arr[i * 3 + 1] = rand() * 8.5 - 0.5;
      arr[i * 3 + 2] = (rand() - 0.5) * 24;
    }
    return arr;
  }, []);

  useFrame(({ clock }) => {
    if (!ref.current) return;
    ref.current.rotation.y = Math.sin(clock.elapsedTime * 0.04) * 0.15;
    ref.current.position.y = Math.sin(clock.elapsedTime * 0.4) * 0.35;
  });

  if (!enabled) return null;

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        map={tex.glow}
        color="#ffe8a8"
        size={0.28}
        transparent
        opacity={0.85}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        sizeAttenuation
      />
    </points>
  );
}

/** Dynamic lighting, fog, restoration smoothing, and scene readiness reporter */
function WorldDirector() {
  const hemiRef = useRef<THREE.HemisphereLight>(null);
  const sunRef = useRef<THREE.DirectionalLight>(null);
  const { scene, gl } = useThree();
  const fpsAccum = useRef({ frames: 0, time: 0 });
  const readinessReported = useRef(false);
  const step = useGameStore((s) => (s.preview || s.world).step);
  const phase = useGameStore((s) => (s.preview || s.world).phase);

  useFrame((_, rawDt) => {
    // Report readiness only after R3F has entered its frame loop. This proves
    // the WebGL renderer mounted and produced a frame, unlike a mount-only
    // effect which can run before the first render has completed.
    if (!readinessReported.current && gl.info.render.frame > 0) {
      // useFrame runs before the current draw; a non-zero frame counter proves
      // the renderer completed at least one prior frame successfully.
      readinessReported.current = true;
      playerBus.loadingProgress = 100;
      playerBus.sceneReady = true;
    }

    const dt = Math.min(rawDt, 0.05);
    const targetRestore = Math.max(playerBus.heartCharge, step >= 4 || phase === 'complete' ? 1 : step >= 3 ? 0.58 : step >= 2 ? 0.32 : step >= 1 ? 0.14 : 0);
    playerBus.restorationVisual = THREE.MathUtils.lerp(playerBus.restorationVisual, targetRestore, Math.min(1, dt * 1.1));
    const r = playerBus.restorationVisual;

    if (hemiRef.current) {
      hemiRef.current.intensity = 1.05 + r * 0.85;
      hemiRef.current.color.set('#a8d6e8').lerp(new THREE.Color('#e6f7ff'), r);
    }
    if (sunRef.current) {
      sunRef.current.intensity = 2.0 + r * 1.45;
      sunRef.current.color.set('#ffd6a6').lerp(new THREE.Color('#fff2cf'), r);
    }
    if (scene.fog instanceof THREE.Fog) {
      scene.fog.color.set('#376074').lerp(new THREE.Color('#8ec8e4'), r);
      scene.fog.near = 26 + r * 8;
      scene.fog.far = 76 + r * 24;
    }

    // Track real FPS + draw calls (throttled ~1s)
    fpsAccum.current.frames++;
    fpsAccum.current.time += rawDt;
    if (fpsAccum.current.time >= 1) {
      playerBus.fps = Math.round(fpsAccum.current.frames / fpsAccum.current.time);
      playerBus.drawCalls = gl.info.render.calls;
      fpsAccum.current.frames = 0;
      fpsAccum.current.time = 0;
    }
  });

  return (
    <>
      <fog attach="fog" args={['#5d8da4', 28, 86]} />
      <hemisphereLight ref={hemiRef} args={['#d8f1fa', '#69999c', 1.45]} />
      <directionalLight
        ref={sunRef}
        position={[-14, 18, 12]}
        intensity={2.4}
        color="#ffe6be"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-left={-20}
        shadow-camera-right={20}
        shadow-camera-top={20}
        shadow-camera-bottom={-20}
        shadow-camera-near={2}
        shadow-camera-far={55}
        shadow-bias={-0.0005}
      />
      <directionalLight position={[14, 8, -12]} intensity={0.85} color="#8eeaf0" />
      {/* Soft upward cloud-sea bounce light so floating island cliffs look warm & sculpted */}
      <directionalLight position={[0, -16, 8]} intensity={1.05} color="#9fd8e6"       />
    </>
  );
}

/** 3D navigation marker: a glowing pillar at the active mission waypoint. */
function MissionMarker() {
  const ref = useRef<THREE.Mesh>(null);
  const step = useGameStore((s) => (s.preview || s.world).step);
  const missionPhase = useGameStore((s) => s.missionPhase);
  const overlay = useGameStore((s) => s.overlay);
  const screen = useGameStore((s) => s.screen);
  const arrivalHandled = useRef(false);
  const lastStep = useRef(step);

  useFrame(({ clock }) => {
    if (lastStep.current !== step) {
      lastStep.current = step;
      arrivalHandled.current = false;
    }
    const active = missionPhase === 'introducing' || missionPhase === 'active';
    if (!ref.current) return;
    ref.current.visible = active;
    if (active) {
      const t = clock.elapsedTime;
      ref.current.position.set(playerBus.questTarget[0], playerBus.questTarget[1] + 0.12, playerBus.questTarget[2]);
      ref.current.scale.setScalar(0.9 + Math.sin(t * 5) * 0.1);
      const mat = ref.current.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.35 + Math.sin(t * 6) * 0.15;
      const distance = Math.hypot(
        playerBus.x - playerBus.questTarget[0],
        playerBus.z - playerBus.questTarget[2],
      );
      if (missionPhase === 'introducing' && screen === 'playing' && overlay === null && distance < 3.6 && !arrivalHandled.current) {
        arrivalHandled.current = true;
        playerBus.controlsEnabled = false;
        triggerCameraCue(playerBus.questTarget, [0, 2.5, 6.5], 2.4);
        useGameStore.getState().setOverlay('mission');
      }
    } else {
      arrivalHandled.current = false;
    }
  });

  return (
    <mesh ref={ref} visible={false}>
      <cylinderGeometry args={[0.3, 16, 0.3, 16]} />
      <meshBasicMaterial color="#f5cc78" transparent opacity={0.5} blending={THREE.AdditiveBlending} depthWrite={false} />
    </mesh>
  );
}

/** Per-repetition energy motes travel from the explorer to the current relic. */
function QuestEnergyStream() {
  const ref = useRef<THREE.Points>(null);
  const positions = useMemo(() => new Float32Array(24 * 3), []);
  useFrame(({ clock }, dt) => {
    if (!ref.current) return;
    const pulse = playerBus.energyPulse;
    ref.current.visible = pulse > 0.02;
    if (pulse <= 0.02) return;
    const state = useGameStore.getState();
    const step = state.activeMissionStep ?? (state.preview || state.world).step;
    const target: [number, number, number] = step === 1 ? [4.1, 1.4, 0] :
      step === 2 ? [8.0, 2.0, -5.2] : [-4.0, 3.0, -1.6];
    for (let i = 0; i < 24; i++) {
      const travel = (i / 24 + clock.elapsedTime * 0.9) % 1;
      const swirl = Math.sin(clock.elapsedTime * 7 + i * 1.7) * 0.18 * pulse;
      positions[i * 3] = THREE.MathUtils.lerp(playerBus.x, target[0], travel) + swirl;
      positions[i * 3 + 1] = THREE.MathUtils.lerp(playerBus.y + 1.0, target[1], travel) + Math.cos(clock.elapsedTime * 6 + i) * 0.14 * pulse;
      positions[i * 3 + 2] = THREE.MathUtils.lerp(playerBus.z, target[2], travel) + Math.cos(clock.elapsedTime * 5 + i * 1.3) * 0.18 * pulse;
    }
    const attribute = ref.current.geometry.attributes.position as THREE.BufferAttribute;
    attribute.needsUpdate = true;
    playerBus.energyPulse = Math.max(0, pulse - dt * 1.05);
  });
  return (
    <points ref={ref} visible={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color="#ffe8a3" size={0.105} transparent opacity={0.9} blending={THREE.AdditiveBlending} depthWrite={false} />
    </points>
  );
}

function SceneContent() {
  const graphics = useGameStore((s) => s.graphics);
  const step = useGameStore((s) => (s.preview || s.world).step);
  const missionPhase = useGameStore((s) => s.missionPhase);
  const highlightBeacon = missionPhase === 'introducing' && step === 0;
  const highlightBridge = missionPhase === 'introducing' && step === 1;
  const highlightCrystal = missionPhase === 'introducing' && step === 2;
  const highlightHeart = missionPhase === 'introducing' && step === 3;

  return (
    <>
      <SkyDome />
      <WorldDirector />
      <CameraRig />
      <MissionMarker />\n      <QuestEnergyStream />

      {/* Main Starting Island + Waterfalls */}
      <SculptedIsland
        x={MAIN_ISLAND.x}
        y={MAIN_ISLAND.y}
        z={MAIN_ISLAND.z}
        radius={MAIN_ISLAND.radius}
        depth={MAIN_ISLAND.depth}
        seedVal={1}
        withWaterfall
      />

      {/* Eastern Crystal Sanctum Island */}
      <SculptedIsland
        x={CRYSTAL_ISLAND.x}
        y={CRYSTAL_ISLAND.y}
        z={CRYSTAL_ISLAND.z}
        radius={CRYSTAL_ISLAND.radius}
        depth={CRYSTAL_ISLAND.depth}
        seedVal={2}
        withWaterfall
      />

      {/* Stepping Overlook Islets */}
      {OVERLOOK_ISLETS.map((isl, i) => (
        <SculptedIsland
          key={isl.id}
          x={isl.x}
          y={isl.y}
          z={isl.z}
          radius={isl.radius}
          depth={isl.depth}
          seedVal={10 + i}
        />
      ))}

      {/* Distant Floating Kingdoms for epic horizon scale */}
      {DISTANT_ISLANDS.map((d, i) => (
        <group key={i} position={d.pos}>
          <SculptedIsland x={0} y={0} z={0} radius={d.r} depth={d.depth} seedVal={30 + i} withCrystal={false} />
          {d.hasTower && (
            <group position={[0, 0.2, 0]}>
              <mesh position={[0, 2.5, 0]}>
                <cylinderGeometry args={[0.9, 1.35, 5, 8]} />
                <meshStandardMaterial color="#b4c0be" roughness={0.9} />
              </mesh>
              <mesh position={[0, 5.8, 0]}>
                <coneGeometry args={[1.4, 2.2, 8]} />
                <meshStandardMaterial color="#67939c" roughness={0.85} />
              </mesh>
            </group>
          )}
        </group>
      ))}

      {/* Ancient Beacon Temple, Bridge, Crystal Shrine */}
      <AncientBeacon highlight={highlightBeacon} />
      <ReconstructingBridge highlight={highlightBridge} />
      <CrystalShrine highlight={highlightCrystal} />
      <StoneLanterns />
      <BonusShards />

      {/* Trees & Meadows */}
      {MAIN_TREES.map((t, i) => (
        <CanopyTree key={i} pos={t.pos} scale={t.scale} tint={t.tint} index={i} />
      ))}
      <Meadows enabled={graphics.vegetation} />

      {/* Atmosphere & Life */}
      <CloudSea />
      <SkyBirds />
      <SkyMotes enabled={graphics.particles} />

      {/* Playable Character + NOVA companion */}
      <Adventurer />
    </>
  );
}

class CanvasErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    playerBus.sceneReady = true;
    playerBus.loadingProgress = 100;
  }
  render() {
    if (this.state.failed) {
      return (
        <div className="webgl-fallback">
          <h2>Dawn Atoll — Low-Graphics Mode</h2>
          <p>WebGL 3D rendering is unavailable on this device. All quests, NOVA voice controls, and progression remain playable.</p>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function WorldScene() {
  const graphics = useGameStore((s) => s.graphics);

  return (
    <div className="world-canvas-root" aria-label="RepRealm 3D Floating Kingdom World">
      <CanvasErrorBoundary>
        <Canvas
          shadows={graphics.shadows}
          dpr={[1, graphics.dpr]}
          camera={{ position: [14, 9.2, 18], fov: 46, near: 0.2, far: 220 }}
          gl={{
            antialias: graphics.preset !== 'low',
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.08,
          }}
          onCreated={({ gl }) => {
            gl.domElement.addEventListener('webglcontextlost', (e) => {
              e.preventDefault();
            });
          }}
        >
          <SceneContent />
        </Canvas>
      </CanvasErrorBoundary>
    </div>
  );
}
