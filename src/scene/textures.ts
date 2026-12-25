import * as THREE from 'three';

function seeded(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function makeCanvas(size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  return canvas;
}

export interface TexturePack {
  grass: THREE.CanvasTexture;
  rock: THREE.CanvasTexture;
  stone: THREE.CanvasTexture;
  wood: THREE.CanvasTexture;
  waterfall: THREE.CanvasTexture;
  glow: THREE.CanvasTexture;
  dispose: () => void;
}

let cached: TexturePack | null = null;

export function getWorldTextures(): TexturePack {
  if (cached) return cached;

  // 1. Painterly stylized grass texture
  const grassC = makeCanvas(512);
  const gCtx = grassC.getContext('2d')!;
  const randG = seeded(101);
  gCtx.fillStyle = '#4e9668';
  gCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 650; i++) {
    const x = randG() * 512;
    const y = randG() * 512;
    const r = 8 + randG() * 28;
    const shade = ['#59a870', '#44895d', '#68b679', '#3d7c57', '#75c07d'][Math.floor(randG() * 5)];
    gCtx.globalAlpha = 0.22;
    gCtx.fillStyle = shade;
    gCtx.beginPath();
    gCtx.arc(x, y, r, 0, Math.PI * 2);
    gCtx.fill();
  }
  // Tiny blade strokes & subtle clover dots
  gCtx.globalAlpha = 0.35;
  for (let i = 0; i < 1200; i++) {
    const x = randG() * 512;
    const y = randG() * 512;
    gCtx.strokeStyle = randG() > 0.45 ? '#87d188' : '#2e6a4a';
    gCtx.lineWidth = 1.6;
    gCtx.beginPath();
    gCtx.moveTo(x, y);
    gCtx.lineTo(x + (randG() - 0.5) * 6, y - 5 - randG() * 7);
    gCtx.stroke();
  }
  const grass = new THREE.CanvasTexture(grassC);
  grass.wrapS = grass.wrapT = THREE.RepeatWrapping;
  grass.repeat.set(3, 3);
  grass.colorSpace = THREE.SRGBColorSpace;

  // 2. Stratified warm fantasy cliff rock texture (sunlit sandstone-slate)
  const rockC = makeCanvas(512);
  const rCtx = rockC.getContext('2d')!;
  const randR = seeded(202);
  const rGrad = rCtx.createLinearGradient(0, 0, 0, 512);
  rGrad.addColorStop(0, '#9a9e96');
  rGrad.addColorStop(0.26, '#a99984');
  rGrad.addColorStop(0.55, '#869092');
  rGrad.addColorStop(0.84, '#6b7e86');
  rGrad.addColorStop(1, '#586e7a');
  rCtx.fillStyle = rGrad;
  rCtx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 16) {
    rCtx.fillStyle = randR() > 0.5 ? 'rgba(220,210,190,0.08)' : 'rgba(18,28,36,0.16)';
    rCtx.beginPath();
    rCtx.moveTo(0, y);
    for (let x = 0; x <= 512; x += 32) {
      rCtx.lineTo(x, y + (randR() - 0.5) * 14);
    }
    rCtx.lineTo(512, y + 18);
    rCtx.lineTo(0, y + 18);
    rCtx.closePath();
    rCtx.fill();
  }
  for (let i = 0; i < 420; i++) {
    rCtx.fillStyle = randR() > 0.5 ? 'rgba(255,244,218,0.06)' : 'rgba(15,24,30,0.12)';
    rCtx.fillRect(randR() * 512, randR() * 512, 10 + randR() * 34, 4 + randR() * 14);
  }
  const rock = new THREE.CanvasTexture(rockC);
  rock.wrapS = rock.wrapT = THREE.RepeatWrapping;
  rock.repeat.set(2, 1.5);
  rock.colorSpace = THREE.SRGBColorSpace;

  // 3. Ancient carved sandstone/limestone with subtle moss
  const stoneC = makeCanvas(256);
  const sCtx = stoneC.getContext('2d')!;
  const randS = seeded(303);
  sCtx.fillStyle = '#c8c0aa';
  sCtx.fillRect(0, 0, 256, 256);
  sCtx.strokeStyle = 'rgba(72,76,68,0.32)';
  sCtx.lineWidth = 3;
  for (let y = 0; y < 256; y += 64) {
    sCtx.beginPath();
    sCtx.moveTo(0, y);
    sCtx.lineTo(256, y);
    sCtx.stroke();
    const offset = (y / 64) % 2 === 0 ? 0 : 64;
    for (let x = offset; x < 256; x += 128) {
      sCtx.beginPath();
      sCtx.moveTo(x, y);
      sCtx.lineTo(x, y + 64);
      sCtx.stroke();
    }
  }
  for (let i = 0; i < 240; i++) {
    sCtx.fillStyle = randS() > 0.7 ? 'rgba(84,132,96,0.14)' : 'rgba(90,82,66,0.09)';
    sCtx.beginPath();
    sCtx.arc(randS() * 256, randS() * 256, 3 + randS() * 10, 0, Math.PI * 2);
    sCtx.fill();
  }
  const stone = new THREE.CanvasTexture(stoneC);
  stone.wrapS = stone.wrapT = THREE.RepeatWrapping;
  stone.colorSpace = THREE.SRGBColorSpace;

  // 4. Warm weathered bridge plank texture
  const woodC = makeCanvas(256);
  const wCtx = woodC.getContext('2d')!;
  const randW = seeded(404);
  wCtx.fillStyle = '#9c784d';
  wCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 6) {
    wCtx.fillStyle = randW() > 0.5 ? 'rgba(130,90,52,0.38)' : 'rgba(220,185,130,0.18)';
    wCtx.fillRect(0, y, 256, 3 + randW() * 3);
  }
  const wood = new THREE.CanvasTexture(woodC);
  wood.wrapS = wood.wrapT = THREE.RepeatWrapping;
  wood.colorSpace = THREE.SRGBColorSpace;

  // 5. Waterfall vertical streaks & foam
  const wfC = makeCanvas(256);
  const wfCtx = wfC.getContext('2d')!;
  const randWf = seeded(505);
  const wfGrad = wfCtx.createLinearGradient(0, 0, 256, 0);
  wfGrad.addColorStop(0, 'rgba(155,245,255,0.3)');
  wfGrad.addColorStop(0.5, 'rgba(215,252,255,0.85)');
  wfGrad.addColorStop(1, 'rgba(155,245,255,0.3)');
  wfCtx.fillStyle = wfGrad;
  wfCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 95; i++) {
    wfCtx.fillStyle = randWf() > 0.4 ? 'rgba(255,255,255,0.58)' : 'rgba(90,210,235,0.36)';
    wfCtx.fillRect(randWf() * 256, randWf() * 256, 3 + randWf() * 9, 24 + randWf() * 68);
  }
  const waterfall = new THREE.CanvasTexture(wfC);
  waterfall.wrapS = waterfall.wrapT = THREE.RepeatWrapping;
  waterfall.colorSpace = THREE.SRGBColorSpace;

  // 6. Soft radial glow sprite
  const glC = makeCanvas(128);
  const glCtx = glC.getContext('2d')!;
  const glGrad = glCtx.createRadialGradient(64, 64, 2, 64, 64, 62);
  glGrad.addColorStop(0, 'rgba(255,255,255,1)');
  glGrad.addColorStop(0.28, 'rgba(255,246,210,0.75)');
  glGrad.addColorStop(0.62, 'rgba(190,245,255,0.22)');
  glGrad.addColorStop(1, 'rgba(190,245,255,0)');
  glCtx.fillStyle = glGrad;
  glCtx.fillRect(0, 0, 128, 128);
  const glow = new THREE.CanvasTexture(glC);

  cached = {
    grass,
    rock,
    stone,
    wood,
    waterfall,
    glow,
    dispose: () => {
      grass.dispose();
      rock.dispose();
      stone.dispose();
      wood.dispose();
      waterfall.dispose();
      glow.dispose();
      cached = null;
    },
  };
  return cached;
}
