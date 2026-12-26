import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { playerBus } from '../game/playerBus';
import { useGameStore } from '../state/gameStore';

const tmpTarget = new THREE.Vector3();
const tmpDesired = new THREE.Vector3();

export default function CameraRig() {
  const { camera, gl } = useThree();
  const smoothLook = useRef(new THREE.Vector3(-1.5, 1.5, 0));
  const dragState = useRef<{ active: boolean; x: number; y: number }>({ active: false, x: 0, y: 0 });

  useEffect(() => {
    const dom = gl.domElement;
    const onDown = (e: PointerEvent) => {
      if (useGameStore.getState().screen !== 'playing' || useGameStore.getState().overlay !== null) return;
      if (e.button !== 0 && e.button !== 2) return;
      dragState.current = { active: true, x: e.clientX, y: e.clientY };
    };
    const onMove = (e: PointerEvent) => {
      if (!dragState.current.active) return;
      const dx = e.clientX - dragState.current.x;
      const dy = e.clientY - dragState.current.y;
      dragState.current.x = e.clientX;
      dragState.current.y = e.clientY;
      const sens = useGameStore.getState().graphics.sensitivity || 1;
      playerBus.camYaw -= dx * 0.0065 * sens;
      playerBus.camPitch = THREE.MathUtils.clamp(playerBus.camPitch + dy * 0.005 * sens, 0.08, 1.05);
    };
    const onUp = () => {
      dragState.current.active = false;
    };
    const onWheel = (e: WheelEvent) => {
      if (useGameStore.getState().screen !== 'playing' || useGameStore.getState().overlay !== null) return;
      playerBus.camDist = THREE.MathUtils.clamp(playerBus.camDist + e.deltaY * 0.005, 4.8, 16.5);
    };
    dom.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    dom.addEventListener('wheel', onWheel, { passive: true });
    return () => {
      dom.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      dom.removeEventListener('wheel', onWheel);
    };
  }, [gl]);

  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const t = clock.elapsedTime;
    const { screen, graphics, overlay } = useGameStore.getState();

    // 1. Cinematic sweeping menu / loading camera showcasing the entire floating kingdom
    if (screen === 'loading' || (screen === 'menu' && overlay !== 'intro' && overlay !== 'welcome')) {
      const sway = graphics.reducedMotion ? 0 : Math.sin(t * 0.14) * 0.42;
      const angle = 0.52 + sway;
      const dist = 21.5;
      tmpDesired.set(
        2.0 + Math.sin(angle) * dist,
        8.6 + (graphics.reducedMotion ? 0 : Math.sin(t * 0.22) * 1.1),
        Math.cos(angle) * dist,
      );
      tmpTarget.set(1.2, 1.6, -1.2);
      camera.position.lerp(tmpDesired, Math.min(1, dt * 2.2));
      smoothLook.current.lerp(tmpTarget, Math.min(1, dt * 2.5));
      camera.lookAt(smoothLook.current);
      return;
    }

    // 2. Temporary dramatic focus cue (bridge rebuild / crystal / beacon restoration)
    if (playerBus.camCue && performance.now() < playerBus.camCue.until) {
      const [tx, ty, tz] = playerBus.camCue.target;
      const [ox, oy, oz] = playerBus.camCue.offset;
      tmpDesired.set(tx + ox, ty + oy, tz + oz);
      tmpTarget.set(tx, ty, tz);
      camera.position.lerp(tmpDesired, Math.min(1, dt * 2.8));
      smoothLook.current.lerp(tmpTarget, Math.min(1, dt * 3.4));
      camera.lookAt(smoothLook.current);
      return;
    } else if (playerBus.camCue) {
      playerBus.camCue = null;
    }

    // 3. Smooth third-person orbit follow camera
    const cosP = Math.cos(playerBus.camPitch);
    const sinP = Math.sin(playerBus.camPitch);
    const offX = Math.sin(playerBus.camYaw) * cosP * playerBus.camDist;
    const offZ = Math.cos(playerBus.camYaw) * cosP * playerBus.camDist;
    const offY = sinP * playerBus.camDist + 1.5;

    tmpTarget.set(playerBus.x, playerBus.y + 1.25, playerBus.z);
    tmpDesired.set(tmpTarget.x + offX, Math.max(0.6, tmpTarget.y + offY), tmpTarget.z + offZ);

    const damp = graphics.reducedMotion ? 10 : 6.5;
    camera.position.lerp(tmpDesired, Math.min(1, dt * damp));
    smoothLook.current.lerp(tmpTarget, Math.min(1, dt * (damp + 2)));
    camera.lookAt(smoothLook.current);
  });

  return null;
}
