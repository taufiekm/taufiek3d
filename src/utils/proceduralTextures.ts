import * as THREE from 'three';
import { isMobileDevice } from './device';

export interface ProceduralTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

export interface GroundPbrTextureSet {
  map: THREE.Texture;
  normalMap: THREE.Texture;
  roughnessMap: THREE.Texture;
  aoMap: THREE.Texture;
}

let cachedRammedEarth: GroundPbrTextureSet | null = null;
let cachedRammedEarthRock: GroundPbrTextureSet | null = null;

function createRammedEarthSet(prefix: string, repeatX: number, repeatY: number): GroundPbrTextureSet {
  const loader = new THREE.TextureLoader();
  const base = `${import.meta.env.BASE_URL}textures/rammed-earth/`;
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

// Real Poliigon Rammed Earth PBR texture set with baked cracked hardpan fissures (1024px JPEGs)
export function getRammedEarthTextures(): GroundPbrTextureSet {
  if (cachedRammedEarth) return cachedRammedEarth;
  cachedRammedEarth = createRammedEarthSet('', 2.6, 2.6);
  return cachedRammedEarth;
}

// Fractured sandstone & sedimentary strata variant for mesas, boulders, outcrops, talus & asteroids
export function getRammedEarthRockTextures(): GroundPbrTextureSet {
  if (cachedRammedEarthRock) return cachedRammedEarthRock;
  cachedRammedEarthRock = createRammedEarthSet('rock_', 1.6, 1.2);
  return cachedRammedEarthRock;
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

let cachedSand: ProceduralTextureSet | null = null;
let cachedRock: ProceduralTextureSet | null = null;
let cachedLavender: ProceduralTextureSet | null = null;
let cachedSlate: ProceduralTextureSet | null = null;
let cachedGlowSprite: THREE.CanvasTexture | null = null;
let cachedContactShadow: THREE.CanvasTexture | null = null;
let cachedDustPuff: THREE.CanvasTexture | null = null;

// HD 1024x1024 Martian desert regolith: sweeping wind-blown ripples, polygonal cracked hardpan & mineral grit
export function getSandTextures(): ProceduralTextureSet {
  if (cachedSand) return cachedSand;
  const size = 1024;
  const rand = mulberry32(101);

  const [cMap, ctxM] = makeCanvas(size);
  const [cBump, ctxB] = makeCanvas(size);
  const [cRough, ctxR] = makeCanvas(size);

  const imgM = ctxM.createImageData(size, size);
  const imgB = ctxB.createImageData(size, size);
  const imgR = ctxR.createImageData(size, size);
  const dM = imgM.data;
  const dB = imgB.data;
  const dR = imgR.data;

  // Tileable 10x10 jittered Voronoi grid for polygonal dry mud-crack hardpan pockets
  const GRID = 10;
  const cellX = new Float32Array(GRID * GRID);
  const cellY = new Float32Array(GRID * GRID);
  for (let cy = 0; cy < GRID; cy++) {
    for (let cx = 0; cx < GRID; cx++) {
      const idx = cy * GRID + cx;
      cellX[idx] = cx + 0.15 + rand() * 0.7;
      cellY[idx] = cy + 0.15 + rand() * 0.7;
    }
  }

  const TWO_PI = Math.PI * 2;
  const invSize = 1 / size;
  const smoothstep = (e0: number, e1: number, x: number) => {
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  };

  for (let y = 0; y < size; y++) {
    const fy = y * invSize;
    const v = fy * TWO_PI;
    const gy = fy * GRID;
    const baseCy = Math.floor(gy);

    for (let x = 0; x < size; x++) {
      const fx = x * invSize;
      const u = fx * TWO_PI;

      // Smooth tileable patch mask separating wind-rippled sand (~78%) from cracked clay hardpan (~22%)
      const patchRaw =
        0.5 +
        0.35 * Math.sin(u * 2 + 0.6) * Math.cos(v * 2 - 0.5) +
        0.25 * Math.sin(u * 3 - v * 2 + 1.1);
      const crackMask = smoothstep(0.68, 0.86, patchRaw);

      // Gentle asymmetric wind-blown sand ripples
      const warp =
        Math.sin(u * 2 + Math.cos(v * 2) * 0.9) * 1.35 +
        Math.cos(u * 3 - v * 2) * 0.55;
      const ph = v * 14 + u * 3 + warp;
      const ripple = Math.sin(ph) + 0.18 * Math.sin(2 * ph - 0.45);
      const rNorm = ripple * (1 - crackMask * 0.85);

      // Delicate, sand-dusted Voronoi mud-crack hairlines
      let crackVal = 0;
      let lipLift = 0;
      if (crackMask > 0.05) {
        const gx = fx * GRID;
        const baseCx = Math.floor(gx);
        let d1 = 99;
        let d2 = 99;
        for (let oy = -1; oy <= 1; oy++) {
          const ny = ((baseCy + oy) % GRID + GRID) % GRID;
          const wrapY = Math.floor((baseCy + oy) / GRID) * GRID;
          for (let ox = -1; ox <= 1; ox++) {
            const nx = ((baseCx + ox) % GRID + GRID) % GRID;
            const wrapX = Math.floor((baseCx + ox) / GRID) * GRID;
            const ci = ny * GRID + nx;
            const dx = gx - (cellX[ci] + wrapX);
            const dy = gy - (cellY[ci] + wrapY);
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < d1) {
              d2 = d1;
              d1 = dist;
            } else if (dist < d2) {
              d2 = dist;
            }
          }
        }
        const edge = d2 - d1;
        if (edge < 0.036) {
          crackVal = (1 - edge / 0.036) * crackMask;
        } else if (edge < 0.075) {
          const lt = 1 - (edge - 0.036) / 0.039;
          lipLift = lt * crackMask * 7;
        }
      }

      // Deterministic fine mineral grit
      let h = (x * 374761393 + y * 668265263) | 0;
      h = ((h ^ (h >> 13)) * 1274126177) | 0;
      const grit = (((h ^ (h >> 16)) >>> 0) / 4294967296 - 0.5) * 2;

      // Soft warm sunlit sand base (#ecc4a8) with gentle ripple shading
      const rCrest = Math.max(0, rNorm);
      const rTrough = Math.max(0, -rNorm);
      let ar = 236 + rCrest * 12 - rTrough * 13 + crackMask * 5 + grit * 5;
      let ag = 196 + rCrest * 9 - rTrough * 10 + crackMask * 3 + grit * 4;
      let ab = 168 + rCrest * 6 - rTrough * 8 - crackMask * 1 + grit * 3;

      if (crackVal > 0) {
        const cm = Math.min(0.45, crackVal * 0.55);
        ar = ar * (1 - cm) + 148 * cm;
        ag = ag * (1 - cm) + 96 * cm;
        ab = ab * (1 - cm) + 76 * cm;
      }

      const bVal = 128 + rNorm * 24 - crackVal * 38 + lipLift + grit * 6;
      const roughVal = 216 - rNorm * 12 + crackVal * 18 - crackMask * 8 + grit * 5;

      const idx = (y * size + x) * 4;
      dM[idx] = Math.max(0, Math.min(255, ar | 0));
      dM[idx + 1] = Math.max(0, Math.min(255, ag | 0));
      dM[idx + 2] = Math.max(0, Math.min(255, ab | 0));
      dM[idx + 3] = 255;

      const bv = Math.max(0, Math.min(255, bVal | 0));
      dB[idx] = bv;
      dB[idx + 1] = bv;
      dB[idx + 2] = bv;
      dB[idx + 3] = 255;

      const rv = Math.max(185, Math.min(250, roughVal | 0));
      dR[idx] = rv;
      dR[idx + 1] = rv;
      dR[idx + 2] = rv;
      dR[idx + 3] = 255;
    }
  }

  ctxM.putImageData(imgM, 0, 0);
  ctxB.putImageData(imgB, 0, 0);
  ctxR.putImageData(imgR, 0, 0);

  cachedSand = {
    map: finalizeTexture(cMap, true, 3, 3),
    bumpMap: finalizeTexture(cBump, false, 3, 3),
    normalMap: heightCanvasToNormalTexture(cBump, 2.6, 3, 3),
    roughnessMap: finalizeTexture(cRough, false, 3, 3),
  };
  return cachedSand;
}

// Soft warm Martian sandstone with subtle sedimentary strata & delicate hairline fractures
// Kept in a bright luminance range (214..248) so it never double-darkens vertexColors * material.color
export function getRockTextures(): ProceduralTextureSet {
  if (cachedRock) return cachedRock;
  const size = 512;
  const rand = mulberry32(202);

  const [cMap, ctxM] = makeCanvas(size);
  const [cBump, ctxB] = makeCanvas(size);
  const [cRough, ctxR] = makeCanvas(size);

  ctxM.fillStyle = '#ece0d8';
  ctxM.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#808080';
  ctxB.fillRect(0, 0, size, size);
  ctxR.fillStyle = '#e0e0e0';
  ctxR.fillRect(0, 0, size, size);

  // Soft horizontal sedimentary sandstone strata bands (bright neutral-warm range)
  for (let y = 0; y < size; y++) {
    const v = (y / size) * Math.PI * 2;
    const strata =
      Math.sin(v * 6.0) * 0.44 +
      Math.sin(v * 13.0 + 1.1) * 0.32 +
      Math.cos(v * 27.0 - 0.5) * 0.18;
    const bandStep = Math.tanh(strata * 1.45);
    const ochre = Math.sin(v * 3.0 + 0.7) * 6;
    const r = Math.min(248, Math.max(214, Math.round(234 + bandStep * 16 + ochre * 0.5)));
    const g = Math.min(244, Math.max(204, Math.round(224 + bandStep * 14 + ochre * 0.6)));
    const b = Math.min(238, Math.max(196, Math.round(216 + bandStep * 12 - ochre * 0.2)));
    ctxM.fillStyle = `rgb(${r},${g},${b})`;
    ctxM.fillRect(0, y, size, 1);

    const bVal = Math.min(210, Math.max(58, Math.round(128 + bandStep * 34)));
    ctxB.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
    ctxB.fillRect(0, y, size, 1);

    const rVal = Math.min(246, Math.max(204, Math.round(226 - bandStep * 14)));
    ctxR.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
    ctxR.fillRect(0, y, size, 1);
  }

  // Soft horizontal bedding seams
  for (let i = 0; i < 16; i++) {
    const baseY = rand() * size;
    ctxM.strokeStyle = `rgba(140, 96, 78, ${0.12 + rand() * 0.08})`;
    ctxM.lineWidth = 1.0 + rand() * 0.8;
    ctxB.strokeStyle = 'rgba(68, 68, 68, 0.35)';
    ctxB.lineWidth = 1.2 + rand() * 0.9;
    ctxR.strokeStyle = 'rgba(244, 244, 244, 0.38)';
    ctxR.lineWidth = 1.4 + rand() * 0.8;
    ctxM.beginPath();
    ctxB.beginPath();
    ctxR.beginPath();
    for (let x = 0; x <= size; x += 16) {
      const yy = baseY + Math.sin((x / size) * Math.PI * 4 + i * 1.9) * (5 + rand() * 4);
      if (x === 0) {
        ctxM.moveTo(x, yy);
        ctxB.moveTo(x, yy);
        ctxR.moveTo(x, yy);
      } else {
        ctxM.lineTo(x, yy);
        ctxB.lineTo(x, yy);
        ctxR.lineTo(x, yy);
      }
    }
    ctxM.stroke();
    ctxB.stroke();
    ctxR.stroke();
  }

  // ~18 delicate cross-fracture hairlines
  for (let i = 0; i < 18; i++) {
    let x = rand() * size;
    let y = rand() * size;
    let ang = (rand() > 0.5 ? Math.PI * 0.5 : Math.PI * 0.32) + (rand() - 0.5) * 0.7;
    const segs = 3 + Math.floor(rand() * 3);
    ctxM.strokeStyle = `rgba(136, 92, 74, ${0.14 + rand() * 0.08})`;
    ctxM.lineWidth = 0.8 + rand() * 0.5;
    ctxB.strokeStyle = 'rgba(64, 64, 64, 0.38)';
    ctxB.lineWidth = 1.0 + rand() * 0.6;
    ctxR.strokeStyle = 'rgba(244, 244, 244, 0.35)';
    ctxR.lineWidth = 1.1 + rand() * 0.5;
    ctxM.beginPath();
    ctxB.beginPath();
    ctxR.beginPath();
    ctxM.moveTo(x, y);
    ctxB.moveTo(x, y);
    ctxR.moveTo(x, y);
    for (let s = 0; s < segs; s++) {
      const len = 18 + rand() * 30;
      x += Math.cos(ang) * len;
      y += Math.sin(ang) * len;
      ang += (rand() - 0.5) * 0.5;
      ctxM.lineTo(x, y);
      ctxB.lineTo(x, y);
      ctxR.lineTo(x, y);
    }
    ctxM.stroke();
    ctxB.stroke();
    ctxR.stroke();
  }

  // Soft weathered clay-sandstone mottling
  for (let i = 0; i < 120; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const rad = 10 + rand() * 28;
    const light = rand() > 0.48;
    const gM = ctxM.createRadialGradient(px, py, 1, px, py, rad);
    gM.addColorStop(
      0,
      light ? 'rgba(255, 246, 236, 0.14)' : 'rgba(176, 134, 114, 0.11)'
    );
    gM.addColorStop(1, 'rgba(0,0,0,0)');
    ctxM.fillStyle = gM;
    ctxM.beginPath();
    ctxM.arc(px, py, rad, 0, Math.PI * 2);
    ctxM.fill();

    const gB = ctxB.createRadialGradient(px, py, 1, px, py, rad);
    gB.addColorStop(0, light ? 'rgba(182,182,182,0.16)' : 'rgba(84,84,84,0.16)');
    gB.addColorStop(1, 'rgba(0,0,0,0)');
    ctxB.fillStyle = gB;
    ctxB.beginPath();
    ctxB.arc(px, py, rad, 0, Math.PI * 2);
    ctxB.fill();
  }

  for (let i = 0; i < 2000; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const s = 0.8 + rand() * 1.4;
    const dark = rand() < 0.52;
    ctxM.fillStyle = dark ? 'rgba(146, 108, 92, 0.14)' : 'rgba(255, 246, 236, 0.14)';
    ctxM.fillRect(px, py, s, s);
    ctxB.fillStyle = dark ? 'rgba(86,86,86,0.2)' : 'rgba(188,188,188,0.18)';
    ctxB.fillRect(px, py, s, s);
    ctxR.fillStyle = dark ? 'rgba(242,242,242,0.24)' : 'rgba(212,212,212,0.24)';
    ctxR.fillRect(px, py, s, s);
  }

  cachedRock = {
    map: finalizeTexture(cMap, true, 1, 1),
    bumpMap: finalizeTexture(cBump, false, 1, 1),
    normalMap: heightCanvasToNormalTexture(cBump, 2.5, 1, 1),
    roughnessMap: finalizeTexture(cRough, false, 1, 1),
  };
  return cachedRock;
}

// HD 512px powdery lavender-quartz cliff base soil with recessed micro-dimples & mineral grit
export function getLavenderTextures(): ProceduralTextureSet {
  if (cachedLavender) return cachedLavender;
  const size = 512;
  const rand = mulberry32(303);

  const [cMap, ctxM] = makeCanvas(size);
  const [cBump, ctxB] = makeCanvas(size);
  const [cRough, ctxR] = makeCanvas(size);

  ctxM.fillStyle = '#e7dcf2';
  ctxM.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#808080';
  ctxB.fillRect(0, 0, size, size);
  ctxR.fillStyle = '#eaeaea';
  ctxR.fillRect(0, 0, size, size);

  // Soft mineral variation across purple dust mounds
  for (let i = 0; i < 95; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const rad = 22 + rand() * 64;
    const g = ctxM.createRadialGradient(px, py, 2, px, py, rad);
    g.addColorStop(
      0,
      i % 2 === 0 ? 'rgba(148, 114, 194, 0.24)' : 'rgba(236, 224, 248, 0.24)'
    );
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctxM.fillStyle = g;
    ctxM.beginPath();
    ctxM.arc(px, py, rad, 0, Math.PI * 2);
    ctxM.fill();
  }

  // Subtle recessed micro-dimples matching the HD regolith ground
  for (let i = 0; i < 28; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const rad = 5 + rand() * 14;
    const outerR = rad * 1.4;
    const gM = ctxM.createRadialGradient(cx, cy, rad * 0.12, cx, cy, outerR);
    gM.addColorStop(0, 'rgba(104, 72, 146, 0.36)');
    gM.addColorStop(0.65, 'rgba(244, 232, 255, 0.32)');
    gM.addColorStop(1, 'rgba(0,0,0,0)');
    ctxM.fillStyle = gM;
    ctxM.beginPath();
    ctxM.arc(cx, cy, outerR, 0, Math.PI * 2);
    ctxM.fill();

    const gB = ctxB.createRadialGradient(cx, cy, rad * 0.1, cx, cy, outerR);
    gB.addColorStop(0, 'rgba(42, 42, 42, 0.72)');
    gB.addColorStop(0.68, 'rgba(212, 212, 212, 0.65)');
    gB.addColorStop(1, 'rgba(128, 128, 128, 0)');
    ctxB.fillStyle = gB;
    ctxB.beginPath();
    ctxB.arc(cx, cy, outerR, 0, Math.PI * 2);
    ctxB.fill();
  }

  // Crisp rocky quartz pores & mineral grit
  for (let i = 0; i < 7200; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const s = 1.0 + rand() * 1.5;
    const dark = rand() < 0.5;
    ctxM.fillStyle = dark ? 'rgba(116, 82, 162, 0.24)' : 'rgba(252, 244, 255, 0.26)';
    ctxM.fillRect(px, py, s, s);
    ctxB.fillStyle = dark ? 'rgba(56,56,56,0.4)' : 'rgba(210,210,210,0.34)';
    ctxB.fillRect(px, py, s, s);
    ctxR.fillStyle = dark ? 'rgba(246,246,246,0.35)' : 'rgba(196,196,196,0.35)';
    ctxR.fillRect(px, py, s, s);
  }

  cachedLavender = {
    map: finalizeTexture(cMap, true, 2, 2),
    bumpMap: finalizeTexture(cBump, false, 2, 2),
    normalMap: heightCanvasToNormalTexture(cBump, 3.4, 2, 2),
    roughnessMap: finalizeTexture(cRough, false, 2, 2),
  };
  return cachedLavender;
}

// HD 512px speckled volcanic slate/asphalt stone for pads, compass plaza, runway & observatory
export function getSlateTextures(): ProceduralTextureSet {
  if (cachedSlate) return cachedSlate;
  const size = 512;
  const rand = mulberry32(404);

  const [cMap, ctxM] = makeCanvas(size);
  const [cBump, ctxB] = makeCanvas(size);
  const [cRough, ctxR] = makeCanvas(size);

  ctxM.fillStyle = '#d2d7e0';
  ctxM.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#808080';
  ctxB.fillRect(0, 0, size, size);
  ctxR.fillStyle = '#c4c4c4';
  ctxR.fillRect(0, 0, size, size);

  for (let i = 0; i < 64; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const rad = 24 + rand() * 72;
    const g = ctxM.createRadialGradient(px, py, 2, px, py, rad);
    g.addColorStop(
      0,
      i % 2 === 0 ? 'rgba(122, 132, 152, 0.18)' : 'rgba(242, 246, 255, 0.16)'
    );
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctxM.fillStyle = g;
    ctxM.beginPath();
    ctxM.arc(px, py, rad, 0, Math.PI * 2);
    ctxM.fill();
  }

  for (let i = 0; i < 9000; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const s = 0.9 + rand() * 1.6;
    const dark = rand() < 0.55;
    ctxM.fillStyle = dark ? 'rgba(64, 72, 90, 0.26)' : 'rgba(245, 248, 255, 0.22)';
    ctxM.fillRect(px, py, s, s);
    ctxB.fillStyle = dark ? 'rgba(62,62,62,0.42)' : 'rgba(202,202,202,0.34)';
    ctxB.fillRect(px, py, s, s);
    ctxR.fillStyle = dark ? 'rgba(240,240,240,0.42)' : 'rgba(155,155,155,0.42)';
    ctxR.fillRect(px, py, s, s);
  }

  cachedSlate = {
    map: finalizeTexture(cMap, true, 2, 2),
    bumpMap: finalizeTexture(cBump, false, 2, 2),
    normalMap: heightCanvasToNormalTexture(cBump, 2.8, 2, 2),
    roughnessMap: finalizeTexture(cRough, false, 2, 2),
  };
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

// HD 512px hand-sculpted clay / stucco plaster for domes, pods, hangar walls, and tower
export function getPlasterTextures(): ProceduralTextureSet {
  if (cachedPlaster) return cachedPlaster;
  const size = 512;
  const rand = mulberry32(505);
  const [cMap, ctxM] = makeCanvas(size);
  const [cBump, ctxB] = makeCanvas(size);
  const [cRough, ctxR] = makeCanvas(size);

  ctxM.fillStyle = '#f2ede6';
  ctxM.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#808080';
  ctxB.fillRect(0, 0, size, size);
  ctxR.fillStyle = '#d4d4d4';
  ctxR.fillRect(0, 0, size, size);

  // Subtle clay thumb-sculpt mottling
  for (let i = 0; i < 160; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const rad = 18 + rand() * 58;
    const light = rand() > 0.45;
    const gM = ctxM.createRadialGradient(px, py, 2, px, py, rad);
    gM.addColorStop(0, light ? 'rgba(255, 252, 248, 0.28)' : 'rgba(182, 168, 156, 0.16)');
    gM.addColorStop(1, 'rgba(0,0,0,0)');
    ctxM.fillStyle = gM;
    ctxM.beginPath();
    ctxM.arc(px, py, rad, 0, Math.PI * 2);
    ctxM.fill();

    const gB = ctxB.createRadialGradient(px, py, 2, px, py, rad);
    gB.addColorStop(0, light ? 'rgba(198,198,198,0.22)' : 'rgba(72,72,72,0.20)');
    gB.addColorStop(1, 'rgba(0,0,0,0)');
    ctxB.fillStyle = gB;
    ctxB.beginPath();
    ctxB.arc(px, py, rad, 0, Math.PI * 2);
    ctxB.fill();
  }

  for (let i = 0; i < 6000; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const s = 0.8 + rand() * 1.6;
    const dark = rand() < 0.5;
    ctxM.fillStyle = dark ? 'rgba(164, 148, 138, 0.16)' : 'rgba(255, 255, 255, 0.22)';
    ctxM.fillRect(px, py, s, s);
    ctxB.fillStyle = dark ? 'rgba(88,88,88,0.28)' : 'rgba(182,182,182,0.26)';
    ctxB.fillRect(px, py, s, s);
    ctxR.fillStyle = dark ? 'rgba(238,238,238,0.36)' : 'rgba(182,182,182,0.36)';
    ctxR.fillRect(px, py, s, s);
  }

  cachedPlaster = {
    map: finalizeTexture(cMap, true, 1, 1),
    bumpMap: finalizeTexture(cBump, false, 1, 1),
    normalMap: heightCanvasToNormalTexture(cBump, 2.8, 1, 1),
    roughnessMap: finalizeTexture(cRough, false, 1, 1),
  };
  return cachedPlaster;
}

// High-res 512px brushed satin metal with anisotropic streaks, bevel panel seams, wear & rivets
export function getBrushedMetalTextures(): ProceduralTextureSet {
  if (cachedMetal) return cachedMetal;
  const size = 512;
  const rand = mulberry32(606);
  const [cMap, ctxM] = makeCanvas(size);
  const [cBump, ctxB] = makeCanvas(size);
  const [cRough, ctxR] = makeCanvas(size);

  ctxM.fillStyle = '#dde2e8';
  ctxM.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#808080';
  ctxB.fillRect(0, 0, size, size);
  ctxR.fillStyle = '#929292';
  ctxR.fillRect(0, 0, size, size);

  // Fine horizontal anisotropic brushed grain
  for (let y = 0; y < size; y++) {
    const shift = Math.round((rand() - 0.5) * 18);
    const v = Math.max(185, Math.min(248, 220 + shift));
    ctxM.fillStyle = `rgb(${v},${Math.min(255, v + 2)},${Math.min(255, v + 6)})`;
    ctxM.fillRect(0, y, size, 1);
    const b = Math.max(85, Math.min(175, 128 + shift));
    ctxB.fillStyle = `rgb(${b},${b},${b})`;
    ctxB.fillRect(0, y, size, 1);
    const r = Math.max(105, Math.min(165, 134 - shift));
    ctxR.fillStyle = `rgb(${r},${r},${r})`;
    ctxR.fillRect(0, y, size, 1);
  }

  // Recessed geometric panel seams + subtle metallic edge-wear highlight
  for (const pos of [128, 256, 384]) {
    ctxM.strokeStyle = 'rgba(255, 255, 255, 0.34)';
    ctxM.lineWidth = 2;
    ctxM.beginPath();
    ctxM.moveTo(0, pos + 3);
    ctxM.lineTo(size, pos + 3);
    ctxM.stroke();

    ctxR.strokeStyle = 'rgb(85, 85, 85)';
    ctxR.lineWidth = 3;
    ctxR.beginPath();
    ctxR.moveTo(0, pos + 3);
    ctxR.lineTo(size, pos + 3);
    ctxR.stroke();

    ctxM.strokeStyle = 'rgba(58, 68, 84, 0.34)';
    ctxM.lineWidth = 3;
    ctxB.strokeStyle = 'rgba(26, 26, 26, 0.78)';
    ctxB.lineWidth = 4;
    ctxR.strokeStyle = 'rgb(230, 230, 230)';
    ctxR.lineWidth = 4;
    ctxM.beginPath(); ctxM.moveTo(0, pos); ctxM.lineTo(size, pos); ctxM.stroke();
    ctxB.beginPath(); ctxB.moveTo(0, pos); ctxB.lineTo(size, pos); ctxB.stroke();
    ctxR.beginPath(); ctxR.moveTo(0, pos); ctxR.lineTo(size, pos); ctxR.stroke();
  }
  ctxM.strokeStyle = 'rgba(58, 68, 84, 0.34)';
  ctxM.lineWidth = 3;
  ctxB.strokeStyle = 'rgba(26, 26, 26, 0.78)';
  ctxB.lineWidth = 4;
  ctxM.beginPath(); ctxM.moveTo(256, 0); ctxM.lineTo(256, size); ctxM.stroke();
  ctxB.beginPath(); ctxB.moveTo(256, 0); ctxB.lineTo(256, size); ctxB.stroke();

  // Raised corner rivets along panel joints
  for (const ry of [24, 112, 144, 240, 272, 368, 400, 488]) {
    for (const rx of [236, 276, 20, 492]) {
      ctxM.fillStyle = 'rgba(78, 88, 106, 0.38)';
      ctxM.beginPath();
      ctxM.arc(rx, ry, 3.2, 0, Math.PI * 2);
      ctxM.fill();
      ctxB.fillStyle = 'rgba(235, 235, 235, 0.84)';
      ctxB.beginPath();
      ctxB.arc(rx, ry, 3.2, 0, Math.PI * 2);
      ctxB.fill();
      ctxR.fillStyle = 'rgb(90, 90, 90)';
      ctxR.beginPath();
      ctxR.arc(rx, ry, 3.2, 0, Math.PI * 2);
      ctxR.fill();
    }
  }

  cachedMetal = {
    map: finalizeTexture(cMap, true, 1, 1),
    bumpMap: finalizeTexture(cBump, false, 1, 1),
    normalMap: heightCanvasToNormalTexture(cBump, 3.0, 1, 1),
    roughnessMap: finalizeTexture(cRough, false, 1, 1),
  };
  return cachedMetal;
}

// HD 512px parallel corrugated ribbed metal sheet for the Airfield hangar roof
export function getCorrugatedRoofTextures(): ProceduralTextureSet {
  if (cachedCorrugated) return cachedCorrugated;
  const size = 512;
  const [cMap, ctxM] = makeCanvas(size);
  const [cBump, ctxB] = makeCanvas(size);
  const [cRough, ctxR] = makeCanvas(size);

  for (let x = 0; x < size; x++) {
    const wave = Math.sin((x / size) * Math.PI * 2 * 12);
    const bright = Math.round(212 + wave * 36);
    const bVal = Math.round(128 + wave * 102);
    const rVal = Math.round(136 - wave * 28);
    ctxM.fillStyle = `rgb(${bright},${Math.min(255, bright + 4)},${Math.min(255, bright + 12)})`;
    ctxM.fillRect(x, 0, 1, size);
    ctxB.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
    ctxB.fillRect(x, 0, 1, size);
    ctxR.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
    ctxR.fillRect(x, 0, 1, size);
  }

  // Crisp cross overlap seam
  ctxM.fillStyle = 'rgba(28, 46, 72, 0.28)';
  ctxM.fillRect(0, 252, size, 8);
  ctxB.fillStyle = 'rgba(34, 34, 34, 0.68)';
  ctxB.fillRect(0, 252, size, 8);
  ctxR.fillStyle = 'rgba(220, 220, 220, 0.6)';
  ctxR.fillRect(0, 252, size, 8);

  cachedCorrugated = {
    map: finalizeTexture(cMap, true, 2, 1),
    bumpMap: finalizeTexture(cBump, false, 2, 1),
    normalMap: heightCanvasToNormalTexture(cBump, 4.6, 2, 1),
    roughnessMap: finalizeTexture(cRough, false, 2, 1),
  };
  return cachedCorrugated;
}

// HD 512px warm wood planks with fine grain streaks, recessed joints & staggered seams
export function getWoodPlankTextures(): ProceduralTextureSet {
  if (cachedWood) return cachedWood;
  const size = 512;
  const rand = mulberry32(707);
  const [cMap, ctxM] = makeCanvas(size);
  const [cBump, ctxB] = makeCanvas(size);
  const [cRough, ctxR] = makeCanvas(size);

  const plankH = 64;
  for (let p = 0; p < size / plankH; p++) {
    const y0 = p * plankH;
    const shade = Math.round((rand() - 0.5) * 28);
    ctxM.fillStyle = `rgb(${216 + shade},${188 + shade},${158 + shade})`;
    ctxM.fillRect(0, y0, size, plankH);
    ctxB.fillStyle = '#929292';
    ctxB.fillRect(0, y0, size, plankH);
    ctxR.fillStyle = '#cdcdcd';
    ctxR.fillRect(0, y0, size, plankH);

    // Organic wood grain lines
    for (let g = 0; g < 24; g++) {
      const gy = y0 + 3 + rand() * (plankH - 6);
      ctxM.strokeStyle = rand() > 0.5 ? 'rgba(130, 82, 46, 0.24)' : 'rgba(248, 226, 198, 0.22)';
      ctxM.lineWidth = 1.0 + rand() * 1.8;
      ctxB.strokeStyle = 'rgba(72, 72, 72, 0.32)';
      ctxB.lineWidth = 1.2;
      ctxM.beginPath();
      ctxB.beginPath();
      for (let x = 0; x <= size; x += 24) {
        const yy = gy + Math.sin(x * 0.03 + g) * 2.6;
        if (x === 0) {
          ctxM.moveTo(x, yy);
          ctxB.moveTo(x, yy);
        } else {
          ctxM.lineTo(x, yy);
          ctxB.lineTo(x, yy);
        }
      }
      ctxM.stroke();
      ctxB.stroke();
    }

    // Horizontal plank bevel seam
    ctxM.fillStyle = 'rgba(84, 52, 32, 0.48)';
    ctxM.fillRect(0, y0, size, 4);
    ctxB.fillStyle = '#202020';
    ctxB.fillRect(0, y0, size, 5);
    ctxR.fillStyle = '#f2f2f2';
    ctxR.fillRect(0, y0, size, 5);

    // Staggered vertical plank joint
    const jx = ((p * 193 + 80) % (size - 64)) + 32;
    ctxM.fillStyle = 'rgba(84, 52, 32, 0.42)';
    ctxM.fillRect(jx, y0, 4, plankH);
    ctxB.fillStyle = '#242424';
    ctxB.fillRect(jx, y0, 4, plankH);
  }

  cachedWood = {
    map: finalizeTexture(cMap, true, 2, 2),
    bumpMap: finalizeTexture(cBump, false, 2, 2),
    normalMap: heightCanvasToNormalTexture(cBump, 3.4, 2, 2),
    roughnessMap: finalizeTexture(cRough, false, 2, 2),
  };
  return cachedWood;
}

// HD 512px miniature carved stone blocks with chiseled mortar recesses & mineral grain
export function getStoneBrickTextures(): ProceduralTextureSet {
  if (cachedStone) return cachedStone;
  const size = 512;
  const rand = mulberry32(808);
  const [cMap, ctxM] = makeCanvas(size);
  const [cBump, ctxB] = makeCanvas(size);
  const [cRough, ctxR] = makeCanvas(size);

  ctxM.fillStyle = '#9b928b';
  ctxM.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#2a2a2a';
  ctxB.fillRect(0, 0, size, size);
  ctxR.fillStyle = '#f2f2f2';
  ctxR.fillRect(0, 0, size, size);

  const rowH = 64;
  const colW = 128;
  for (let row = 0; row < size / rowH; row++) {
    const offset = row % 2 === 0 ? 0 : colW / 2;
    for (let col = -1; col <= size / colW; col++) {
      const bx = col * colW + offset + 6;
      const by = row * rowH + 6;
      const bw = colW - 12;
      const bh = rowH - 12;
      const tone = 212 + Math.round((rand() - 0.5) * 34);
      ctxM.fillStyle = `rgb(${tone},${tone - 5},${tone - 11})`;
      ctxM.beginPath();
      ctxM.roundRect(bx, by, bw, bh, 10);
      ctxM.fill();

      const bTone = 178 + Math.round((rand() - 0.5) * 38);
      ctxB.fillStyle = `rgb(${bTone},${bTone},${bTone})`;
      ctxB.beginPath();
      ctxB.roundRect(bx, by, bw, bh, 10);
      ctxB.fill();

      ctxR.fillStyle = '#c4c4c4';
      ctxR.beginPath();
      ctxR.roundRect(bx, by, bw, bh, 10);
      ctxR.fill();
    }
  }

  for (let i = 0; i < 3600; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const s = 1.0 + rand() * 1.6;
    const dark = rand() < 0.5;
    ctxM.fillStyle = dark ? 'rgba(98,88,82,0.18)' : 'rgba(255,250,245,0.2)';
    ctxM.fillRect(px, py, s, s);
    ctxB.fillStyle = dark ? 'rgba(72,72,72,0.26)' : 'rgba(218,218,218,0.24)';
    ctxB.fillRect(px, py, s, s);
  }

  cachedStone = {
    map: finalizeTexture(cMap, true, 2, 1),
    bumpMap: finalizeTexture(cBump, false, 2, 1),
    normalMap: heightCanvasToNormalTexture(cBump, 4.0, 2, 1),
    roughnessMap: finalizeTexture(cRough, false, 2, 1),
  };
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
