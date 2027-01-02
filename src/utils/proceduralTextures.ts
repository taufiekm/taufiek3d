import * as THREE from 'three';
import { isMobileDevice } from './device';

export interface ProceduralTextureSet {
  map: THREE.Texture;
  bumpMap: THREE.Texture;
  normalMap: THREE.Texture;
  roughnessMap: THREE.Texture;
  aoMap?: THREE.Texture;
}

export interface GroundPbrTextureSet {
  map: THREE.Texture;
  normalMap: THREE.Texture;
  roughnessMap: THREE.Texture;
  aoMap: THREE.Texture;
}

let cachedAsphalt: GroundPbrTextureSet | null = null;
let cachedRockyTrail: GroundPbrTextureSet | null = null;
let cachedRockWall: ProceduralTextureSet | null = null;

function createFullPbrSet(folder: string, repeatX: number, repeatY: number): ProceduralTextureSet {
  const loader = new THREE.TextureLoader();
  const base = `${import.meta.env.BASE_URL}textures/${folder}/`;
  const aniso = isMobileDevice() ? 4 : 8;

  const loadTex = (file: string, isColor: boolean) => {
    const tex = loader.load(`${base}${file}`);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = aniso;
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.channel = 0;
    tex.needsUpdate = true;
    return tex;
  };

  const ao = loadTex('ao.jpg', false);
  return {
    map: loadTex('basecolor.jpg', true),
    bumpMap: ao,
    normalMap: loadTex('normal.jpg', false),
    roughnessMap: loadTex('roughness.jpg', false),
    aoMap: ao,
  };
}

// Real Poly Haven rock_wall_07 PBR texture set (512px JPEGs) for 14daypilot hangar masonry walls
export function getRockWallTextures(): ProceduralTextureSet {
  if (cachedRockWall) return cachedRockWall;
  cachedRockWall = createFullPbrSet('rock-wall', 1.6, 1.2);
  return cachedRockWall;
}

function createPbrSet(
  folder: string,
  prefix: string,
  repeatX: number,
  repeatY: number
): GroundPbrTextureSet {
  const loader = new THREE.TextureLoader();
  const base = `${import.meta.env.BASE_URL}textures/${folder}/`;
  const aniso = isMobileDevice() ? 4 : 8;

  const loadTex = (file: string, isColor: boolean) => {
    const tex = loader.load(`${base}${prefix}${file}`);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = aniso;
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.channel = 0;
    tex.needsUpdate = true;
    return tex;
  };

  return {
    map: loadTex('basecolor.jpg', true),
    normalMap: loadTex('normal.jpg', false),
    roughnessMap: loadTex('roughness.jpg', false),
    aoMap: loadTex('ao.jpg', false),
  };
}

// Real Poly Haven asphalt_02 PBR texture set (1024px JPEGs) for 14daypilot runway & apron
export function getAsphaltTextures(): GroundPbrTextureSet {
  if (cachedAsphalt) return cachedAsphalt;
  cachedAsphalt = createPbrSet('asphalt', '', 0.38, 0.38);
  return cachedAsphalt;
}

// Real Poly Haven rocky_trail_02 PBR texture set with composited organic cracks & gravel AO (1024px JPEGs)
export function getRockyTrailTextures(): GroundPbrTextureSet {
  if (cachedRockyTrail) return cachedRockyTrail;
  cachedRockyTrail = createPbrSet('rocky-trail', '', 3.2, 3.2);
  return cachedRockyTrail;
}

// Convert a grayscale height canvas into a true tangent-space RGB Normal Map using a 3x3 Sobel operator
function heightCanvasToNormalTexture(
  heightCanvas: HTMLCanvasElement,
  strength: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const srcCtx = heightCanvas.getContext('2d')!;
  const src = srcCtx.getImageData(0, 0, w, h).data;

  const [outCanvas, outCtx] = makeCanvas(w);
  const outImg = outCtx.createImageData(w, h);
  const dst = outImg.data;

  const inv255 = 1 / 255;
  for (let y = 0; y < h; y++) {
    const ym1 = (y === 0 ? h - 1 : y - 1) * w;
    const y0 = y * w;
    const yp1 = (y === h - 1 ? 0 : y + 1) * w;
    for (let x = 0; x < w; x++) {
      const xm1 = x === 0 ? w - 1 : x - 1;
      const xp1 = x === w - 1 ? 0 : x + 1;

      const tl = src[(ym1 + xm1) * 4] * inv255;
      const t = src[(ym1 + x) * 4] * inv255;
      const tr = src[(ym1 + xp1) * 4] * inv255;
      const l = src[(y0 + xm1) * 4] * inv255;
      const r = src[(y0 + xp1) * 4] * inv255;
      const bl = src[(yp1 + xm1) * 4] * inv255;
      const b = src[(yp1 + x) * 4] * inv255;
      const br = src[(yp1 + xp1) * 4] * inv255;

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const invLen = 1.0 / Math.sqrt(dx * dx + dy * dy + 1.0);

      const idx = (y0 + x) * 4;
      dst[idx] = Math.round(((-dx * invLen) * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round(((-dy * invLen) * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((invLen * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }
  outCtx.putImageData(outImg, 0, 0);
  return finalizeTexture(outCanvas, false, repeatX, repeatY);
}

// Deterministic hash PRNG so textures look cohesive and never flicker across reloads
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = isMobileDevice() ? 4 : 8;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeCanvas(size = 512): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

let cachedSlate: ProceduralTextureSet | null = null;
let cachedGlowSprite: THREE.CanvasTexture | null = null;
let cachedContactShadow: THREE.CanvasTexture | null = null;
let cachedDustPuff: THREE.CanvasTexture | null = null;

// Real Poly Haven hangar_concrete_floor PBR set (512px JPEGs) for Landing Pad, Compass Plaza & Observatory
export function getSlateTextures(): ProceduralTextureSet {
  if (cachedSlate) return cachedSlate;
  cachedSlate = createFullPbrSet('hangar-concrete', 3, 3);
  return cachedSlate;
}

// Smooth radial glow sprite texture for additive light halos and ground light pools
export function getGlowSpriteTexture(): THREE.CanvasTexture {
  if (cachedGlowSprite) return cachedGlowSprite;
  const size = 256;
  const [canvas, ctx] = makeCanvas(size);
  const c = size / 2;
  const grad = ctx.createRadialGradient(c, c, 0, c, c, c);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
  grad.addColorStop(0.18, 'rgba(255, 255, 255, 0.72)');
  grad.addColorStop(0.45, 'rgba(255, 255, 255, 0.24)');
  grad.addColorStop(0.75, 'rgba(255, 255, 255, 0.05)');
  grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  cachedGlowSprite = tex;
  return cachedGlowSprite;
}

let cachedPlaster: ProceduralTextureSet | null = null;
let cachedMetal: ProceduralTextureSet | null = null;
let cachedCorrugated: ProceduralTextureSet | null = null;
let cachedWood: ProceduralTextureSet | null = null;
let cachedStone: ProceduralTextureSet | null = null;
let cachedWater: {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
} | null = null;
let cachedAirplane: ProceduralTextureSet | null = null;
let cachedWindsock: THREE.CanvasTexture | null = null;

// Real Poly Haven plastered_wall_04 PBR set (512px JPEGs) for domes, pods, ATC tower & clean walls
export function getPlasterTextures(): ProceduralTextureSet {
  if (cachedPlaster) return cachedPlaster;
  cachedPlaster = createFullPbrSet('plaster', 2, 2);
  return cachedPlaster;
}

// Real Poly Haven metal_plate_02 PBR set (512px JPEGs) for Orbi Trade, trim rings, telescope & framing
export function getBrushedMetalTextures(): ProceduralTextureSet {
  if (cachedMetal) return cachedMetal;
  cachedMetal = createFullPbrSet('metal-plate', 2, 2);
  return cachedMetal;
}

// Real Poly Haven worn_corrugated_iron PBR set (512px JPEGs) for Airfield hangar curved roof
export function getCorrugatedRoofTextures(): ProceduralTextureSet {
  if (cachedCorrugated) return cachedCorrugated;
  cachedCorrugated = createFullPbrSet('corrugated-iron', 3, 2);
  return cachedCorrugated;
}

// Real Poly Haven wooden_floor_02 PBR set (512px JPEGs) for Designer Studio deck/stairs & crates/bench
export function getWoodPlankTextures(): ProceduralTextureSet {
  if (cachedWood) return cachedWood;
  cachedWood = createFullPbrSet('wood-planks', 2, 2);
  return cachedWood;
}

// Real Poly Haven stone_pavers PBR set (512px JPEGs) for trail curbs, Booka stones, plinths & rings
export function getStoneBrickTextures(): ProceduralTextureSet {
  if (cachedStone) return cachedStone;
  cachedStone = createFullPbrSet('stone-pavers', 1.5, 1.5);
  return cachedStone;
}

// HD 512px concentric water caustics & gentle ripples for Booking pool & Trading emitter pool
export function getWaterRippleTextures(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
} {
  if (cachedWater) return cachedWater;
  const size = 512;
  const [cMap, ctxM] = makeCanvas(size);
  const [cBump, ctxB] = makeCanvas(size);
  const c = size / 2;

  ctxM.fillStyle = '#c8f4f8';
  ctxM.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#808080';
  ctxB.fillRect(0, 0, size, size);

  for (let r = 24; r < c; r += 30) {
    ctxM.strokeStyle = `rgba(255, 255, 255, ${0.44 - r * 0.0012})`;
    ctxM.lineWidth = 5.5;
    ctxM.beginPath();
    ctxM.arc(c, c, r, 0, Math.PI * 2);
    ctxM.stroke();

    ctxB.strokeStyle = `rgba(232, 232, 232, ${0.64 - r * 0.0016})`;
    ctxB.lineWidth = 7.5;
    ctxB.beginPath();
    ctxB.arc(c, c, r, 0, Math.PI * 2);
    ctxB.stroke();
  }

  const grad = ctxM.createRadialGradient(c, c, 8, c, c, c);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.45)');
  grad.addColorStop(0.55, 'rgba(130, 232, 248, 0.15)');
  grad.addColorStop(1, 'rgba(34, 180, 212, 0.28)');
  ctxM.fillStyle = grad;
  ctxM.fillRect(0, 0, size, size);

  cachedWater = {
    map: finalizeTexture(cMap, true, 1, 1),
    bumpMap: finalizeTexture(cBump, false, 1, 1),
    normalMap: heightCanvasToNormalTexture(cBump, 2.4, 1, 1),
  };
  return cachedWater;
}

// HD 512px satin-clay painted aircraft skin with crisp panel lines, rivets & red trim stripe (zero text)
export function getAirplaneBodyTextures(): ProceduralTextureSet {
  if (cachedAirplane) return cachedAirplane;
  const size = 512;
  const [cMap, ctxM] = makeCanvas(size);
  const [cBump, ctxB] = makeCanvas(size);
  const [cRough, ctxR] = makeCanvas(size);

  ctxM.fillStyle = '#f8f4ef';
  ctxM.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#808080';
  ctxB.fillRect(0, 0, size, size);
  ctxR.fillStyle = '#888888';
  ctxR.fillRect(0, 0, size, size);

  // Crisp geometric panel seams
  ctxM.strokeStyle = 'rgba(138, 146, 160, 0.36)';
  ctxM.lineWidth = 3;
  ctxB.strokeStyle = 'rgba(32, 32, 32, 0.62)';
  ctxB.lineWidth = 4;
  for (const pos of [128, 256, 384]) {
    ctxM.beginPath();
    ctxM.moveTo(0, pos);
    ctxM.lineTo(size, pos);
    ctxM.stroke();
    ctxB.beginPath();
    ctxB.moveTo(0, pos);
    ctxB.lineTo(size, pos);
    ctxB.stroke();
  }
  ctxM.beginPath();
  ctxM.moveTo(256, 0);
  ctxM.lineTo(256, size);
  ctxM.stroke();
  ctxB.beginPath();
  ctxB.moveTo(256, 0);
  ctxB.lineTo(256, size);
  ctxB.stroke();

  // Subtle red fuselage/wing trim band + fine gold pinstripe (no letters or tail numbers)
  ctxM.fillStyle = '#d8423f';
  ctxM.fillRect(0, 236, size, 32);
  ctxM.fillStyle = '#f1c27d';
  ctxM.fillRect(0, 228, size, 6);

  // Crisp aircraft rivets
  for (let x = 24; x < size; x += 36) {
    for (const y of [120, 136, 246, 266, 376, 392]) {
      ctxM.fillStyle = 'rgba(110, 118, 132, 0.38)';
      ctxM.beginPath();
      ctxM.arc(x, y, 2.4, 0, Math.PI * 2);
      ctxM.fill();
      ctxB.fillStyle = 'rgba(228, 228, 228, 0.78)';
      ctxB.beginPath();
      ctxB.arc(x, y, 2.4, 0, Math.PI * 2);
      ctxB.fill();
    }
  }

  cachedAirplane = {
    map: finalizeTexture(cMap, true, 1, 1),
    bumpMap: finalizeTexture(cBump, false, 1, 1),
    normalMap: heightCanvasToNormalTexture(cBump, 2.5, 1, 1),
    roughnessMap: finalizeTexture(cRough, false, 1, 1),
  };
  return cachedAirplane;
}

// Alternating red-and-white striped woven fabric for the Airfield windsock
export function getWindsockTextures(): THREE.CanvasTexture {
  if (cachedWindsock) return cachedWindsock;
  const size = 256;
  const [canvas, ctx] = makeCanvas(size);
  const bands = 6;
  const bh = size / bands;
  for (let i = 0; i < bands; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#dc4c3f' : '#f7f3ee';
    ctx.fillRect(0, i * bh, size, bh);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.06)';
  for (let x = 0; x < size; x += 4) {
    ctx.fillRect(x, 0, 1, size);
  }
  cachedWindsock = finalizeTexture(canvas, true, 1, 1);
  return cachedWindsock;
}

// Soft radial grounding shadow decal matching the warm-plum N8AO bounce tone
export function getContactShadowTexture(): THREE.CanvasTexture {
  if (cachedContactShadow) return cachedContactShadow;
  const size = 128;
  const [canvas, ctx] = makeCanvas(size);
  const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0.0, 'rgba(34, 16, 48, 0.92)');
  grad.addColorStop(0.42, 'rgba(38, 18, 52, 0.62)');
  grad.addColorStop(0.72, 'rgba(42, 20, 56, 0.22)');
  grad.addColorStop(1.0, 'rgba(42, 20, 56, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  cachedContactShadow = tex;
  return cachedContactShadow;
}

// 3D-shaded volumetric billowing lunar dust puff sprite (top-light, bottom-shadow, zero hard edges)
export function getDustPuffTexture(): THREE.CanvasTexture {
  if (cachedDustPuff) return cachedDustPuff;
  const size = 128;
  const [canvas, ctx] = makeCanvas(size);

  const drawLobes = (
    lobes: { x: number; y: number; r: number }[],
    stops: [number, string][]
  ) => {
    for (const l of lobes) {
      const g = ctx.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r);
      for (const [offset, col] of stops) g.addColorStop(offset, col);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(l.x, l.y, l.r, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  // 1. Underside shadow lobes (warm dusky terracotta-plum for 3D clay volume)
  drawLobes(
    [
      { x: 64, y: 74, r: 42 },
      { x: 48, y: 72, r: 32 },
      { x: 80, y: 72, r: 30 },
    ],
    [
      [0.0, 'rgba(150, 92, 84, 0.56)'],
      [0.52, 'rgba(158, 98, 88, 0.28)'],
      [1.0, 'rgba(158, 98, 88, 0.0)'],
    ]
  );

  // 2. Mid-body billowing cloud lobes
  drawLobes(
    [
      { x: 64, y: 64, r: 48 },
      { x: 46, y: 60, r: 34 },
      { x: 82, y: 58, r: 32 },
      { x: 56, y: 72, r: 30 },
      { x: 74, y: 52, r: 30 },
    ],
    [
      [0.0, 'rgba(246, 214, 188, 0.84)'],
      [0.54, 'rgba(238, 198, 168, 0.35)'],
      [1.0, 'rgba(238, 198, 168, 0.0)'],
    ]
  );

  // 3. Sunlit top-left rim highlights
  drawLobes(
    [
      { x: 54, y: 50, r: 34 },
      { x: 70, y: 46, r: 26 },
      { x: 46, y: 58, r: 24 },
    ],
    [
      [0.0, 'rgba(255, 250, 240, 0.86)'],
      [0.5, 'rgba(255, 245, 232, 0.38)'],
      [1.0, 'rgba(255, 245, 232, 0.0)'],
    ]
  );

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  cachedDustPuff = tex;
  return cachedDustPuff;
}

let cachedRoverTrack: THREE.CanvasTexture | null = null;
export function getRoverTrackDecalTexture(): THREE.CanvasTexture {
  if (cachedRoverTrack) return cachedRoverTrack;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size * 0.5;

  // Soft concentric hover-scorch / displaced sand ring
  const g = ctx.createRadialGradient(c, c, c * 0.08, c, c, c * 0.92);
  g.addColorStop(0.0, 'rgba(42, 22, 16, 0.45)');
  g.addColorStop(0.45, 'rgba(58, 30, 20, 0.52)');
  g.addColorStop(0.75, 'rgba(130, 74, 52, 0.24)');
  g.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(c, c, c * 0.92, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  cachedRoverTrack = tex;
  return cachedRoverTrack;
}
