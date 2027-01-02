import { Suspense, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { getIslandRadiusAtAngle, getTerrainHeight, ISLAND_SCALE } from '../../utils/terrain';
import {
  getRockyTrailTextures,
  getSlateTextures,
  getStoneBrickTextures,
} from '../../utils/proceduralTextures';
import { ZONES } from '../../data/portfolioData';
import { isMobileDevice } from '../../utils/device';
import { ContactShadowDecal } from './GlowHalo';

const ISLAND_NORMAL_055 = new THREE.Vector2(0.55, 0.55);
const ISLAND_NORMAL_070 = new THREE.Vector2(0.7, 0.7);
const ISLAND_NORMAL_120 = new THREE.Vector2(1.2, 1.2);
const ISLAND_NORMAL_140 = new THREE.Vector2(1.4, 1.4);
const ISLAND_NORMAL_145 = new THREE.Vector2(1.45, 1.45);
const ISLAND_NORMAL_160 = new THREE.Vector2(1.6, 1.6);

const BOULDER_GLB_URL = `${import.meta.env.BASE_URL}models/boulder-01.glb`;
const STONES_GLB_URL = `${import.meta.env.BASE_URL}models/namaqualand-stones.glb`;
const DESERT_BUSHES_GLB_URL = `${import.meta.env.BASE_URL}models/desert-bushes.glb`;

useGLTF.preload(BOULDER_GLB_URL);
useGLTF.preload(STONES_GLB_URL);
useGLTF.preload(DESERT_BUSHES_GLB_URL);

function cloneFoliageMat(
  raw: THREE.Material | THREE.Material[] | undefined,
  uniforms: { uTime: { value: number } }
): THREE.MeshStandardMaterial {
  const src = Array.isArray(raw) ? raw[0] : raw;
  const std = src as THREE.MeshStandardMaterial | undefined;
  const mat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#dcecc8'),
    map: std?.map ?? null,
    normalMap: std?.normalMap ?? null,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughnessMap: std?.roughnessMap ?? null,
    roughness: 0.82,
    metalness: 0.0,
    alphaTest: 0.26,
    transparent: false,
    depthWrite: true,
    side: THREE.DoubleSide,
    envMapIntensity: 0.92,
  });
  mat.customProgramCacheKey = () => 'mars-bush-wind-sway-v1';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>\nuniform float uTime;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float windWeight = smoothstep(0.04, 0.48, transformed.y);
        #ifdef USE_INSTANCING
          vec3 instPos = instanceMatrix[3].xyz;
        #else
          vec3 instPos = vec3(0.0);
        #endif
        float phase = instPos.x * 0.42 + instPos.z * 0.37;
        float gust = sin(uTime * 1.45 + phase) * 0.045 + sin(uTime * 2.85 + phase * 1.9 + transformed.x * 3.5) * 0.016;
        float crossGust = cos(uTime * 1.15 + phase * 1.3) * 0.024;
        transformed.x += gust * windWeight;
        transformed.z += crossGust * windWeight;`
      );
  };
  return mat;
}

function clonePhotogrammetryMat(raw: THREE.Material | THREE.Material[] | undefined, normalStrength = 1.25): THREE.MeshStandardMaterial {
  const src = Array.isArray(raw) ? raw[0] : raw;
  const std = src as THREE.MeshStandardMaterial | undefined;
  const mat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ffffff'),
    map: std?.map ?? null,
    normalMap: std?.normalMap ?? null,
    normalScale: new THREE.Vector2(normalStrength, normalStrength),
    roughnessMap: std?.roughnessMap ?? null,
    roughness: 0.92,
    metalness: 0.02,
    side: THREE.DoubleSide,
    vertexColors: false,
    envMapIntensity: 0.5,
  });
  return mat;
}

function extractFirstMesh(scene: THREE.Object3D): THREE.Mesh | null {
  let found: THREE.Mesh | null = null;
  scene.traverse((child) => {
    if (!found && (child as THREE.Mesh).isMesh) {
      found = child as THREE.Mesh;
    }
  });
  return found;
}

function extractNamedMeshes(scene: THREE.Object3D, names: string[]): THREE.Mesh[] {
  const byName = new Map<string, THREE.Mesh>();
  scene.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      byName.set(child.name, child as THREE.Mesh);
    }
  });
  const out: THREE.Mesh[] = [];
  for (const n of names) {
    const m = byName.get(n);
    if (m) out.push(m);
  }
  return out.length > 0 ? out : Array.from(byName.values());
}

interface RockClusterSpec {
  pos: [number, number, number];
  scale: number;
  layers?: number;
  seed: number;
  lavenderBase?: boolean;
}

// Layered coral-terracotta mesa rock clusters framing the island and separating zones
const ROCK_CLUSTERS: RockClusterSpec[] = [
  // Front-left & front-right framing Arrival Pad
  { pos: [-11.5 * ISLAND_SCALE, 0, 16.5 * ISLAND_SCALE], scale: 1.5 * 1.28, layers: 4, seed: 1, lavenderBase: true },
  { pos: [-15.2 * ISLAND_SCALE, 0, 14.0 * ISLAND_SCALE], scale: 1.15 * 1.28, layers: 3, seed: 2, lavenderBase: true },
  { pos: [11.8 * ISLAND_SCALE, 0, 15.6 * ISLAND_SCALE], scale: 1.55 * 1.28, layers: 4, seed: 3, lavenderBase: true },
  { pos: [15.5 * ISLAND_SCALE, 0, 13.0 * ISLAND_SCALE], scale: 1.1 * 1.28, layers: 3, seed: 4 },
  // Flanking Trading Outpost (lower left)
  { pos: [-22.6 * ISLAND_SCALE, 0, 9.2 * ISLAND_SCALE], scale: 1.65 * 1.28, layers: 4, seed: 5, lavenderBase: true },
  { pos: [-23.4 * ISLAND_SCALE, 0, 2.2 * ISLAND_SCALE], scale: 1.9 * 1.28, layers: 5, seed: 6, lavenderBase: true },
  { pos: [-20.8 * ISLAND_SCALE, 0, -2.6 * ISLAND_SCALE], scale: 1.4 * 1.28, layers: 4, seed: 7, lavenderBase: true },
  // Flanking Pilot Learning Airfield (upper left)
  { pos: [-21.5 * ISLAND_SCALE, 1.0, -14.2 * ISLAND_SCALE], scale: 1.95 * 1.28, layers: 5, seed: 10, lavenderBase: true },
  { pos: [-16.2 * ISLAND_SCALE, 1.3, -18.5 * ISLAND_SCALE], scale: 1.4 * 1.28, layers: 4, seed: 11 },
  { pos: [-7.2 * ISLAND_SCALE, 1.7, -18.0 * ISLAND_SCALE], scale: 1.5 * 1.28, layers: 4, seed: 12, lavenderBase: true },
  // Flanking Observatory & Designer Studio peak (upper center/top)
  { pos: [-1.5 * ISLAND_SCALE, 3.6, -21.8 * ISLAND_SCALE], scale: 2.05 * 1.28, layers: 5, seed: 13, lavenderBase: true },
  { pos: [4.8 * ISLAND_SCALE, 4.1, -24.8 * ISLAND_SCALE], scale: 1.85 * 1.28, layers: 4, seed: 14 },
  { pos: [11.6 * ISLAND_SCALE, 3.4, -21.2 * ISLAND_SCALE], scale: 2.15 * 1.28, layers: 5, seed: 15, lavenderBase: true },
  { pos: [14.5 * ISLAND_SCALE, 2.2, -14.8 * ISLAND_SCALE], scale: 1.55 * 1.28, layers: 4, seed: 16, lavenderBase: true },
  { pos: [9.8 * ISLAND_SCALE, 1.8, -11.5 * ISLAND_SCALE], scale: 1.15 * 1.28, layers: 3, seed: 17, lavenderBase: true },
  { pos: [18.8 * ISLAND_SCALE, 0.4, -9.2 * ISLAND_SCALE], scale: 1.85 * 1.28, layers: 4, seed: 18, lavenderBase: true },
  // Flanking Booking Pavilion (lower right)
  { pos: [23.6 * ISLAND_SCALE, 0, -2.5 * ISLAND_SCALE], scale: 1.7 * 1.28, layers: 4, seed: 19, lavenderBase: true },
  { pos: [24.2 * ISLAND_SCALE, 0, 5.2 * ISLAND_SCALE], scale: 1.5 * 1.28, layers: 4, seed: 20, lavenderBase: true },
  { pos: [21.5 * ISLAND_SCALE, 0, 10.6 * ISLAND_SCALE], scale: 1.25 * 1.28, layers: 3, seed: 21 },
];

const PEBBLES: { x: number; z: number; s: number; c: string }[] = [
  { x: -4.2 * ISLAND_SCALE, z: 19.2 * ISLAND_SCALE, s: 0.54, c: '#f5cbb2' },
  { x: -5.6 * ISLAND_SCALE, z: 17.4 * ISLAND_SCALE, s: 0.36, c: '#e2d4cc' },
  { x: 4.5 * ISLAND_SCALE, z: 18.8 * ISLAND_SCALE, s: 0.58, c: '#fce0c8' },
  { x: 6.1 * ISLAND_SCALE, z: 16.2 * ISLAND_SCALE, s: 0.4, c: '#ebc0a8' },
  { x: -7.8 * ISLAND_SCALE, z: 10.6 * ISLAND_SCALE, s: 0.48, c: '#f5cbb2' },
  { x: 7.4 * ISLAND_SCALE, z: 11.4 * ISLAND_SCALE, s: 0.52, c: '#e2d4cc' },
  { x: -8.6 * ISLAND_SCALE, z: 4.2 * ISLAND_SCALE, s: 0.44, c: '#fce0c8' },
  { x: 8.8 * ISLAND_SCALE, z: 0.8 * ISLAND_SCALE, s: 0.4, c: '#ebc0a8' },
  { x: -4.8 * ISLAND_SCALE, z: 13.8 * ISLAND_SCALE, s: 0.35, c: '#e2d4cc' },
  { x: 4.1 * ISLAND_SCALE, z: 12.6 * ISLAND_SCALE, s: 0.34, c: '#f5cbb2' },
  { x: -11.4 * ISLAND_SCALE, z: 9.8 * ISLAND_SCALE, s: 0.48, c: '#ebc0a8' },
  { x: 11.2 * ISLAND_SCALE, z: 9.5 * ISLAND_SCALE, s: 0.56, c: '#f5cbb2' },
  { x: -19.2 * ISLAND_SCALE, z: 10.2 * ISLAND_SCALE, s: 0.52, c: '#ebc0a8' },
  { x: 19.4 * ISLAND_SCALE, z: 8.2 * ISLAND_SCALE, s: 0.44, c: '#e2d4cc' },
  { x: -16.8 * ISLAND_SCALE, z: -4.2 * ISLAND_SCALE, s: 0.48, c: '#fce0c8' },
  { x: 12.6 * ISLAND_SCALE, z: -5.4 * ISLAND_SCALE, s: 0.5, c: '#ebc0a8' },
  { x: -5.8 * ISLAND_SCALE, z: -13.6 * ISLAND_SCALE, s: 0.42, c: '#f5cbb2' },
  { x: 8.2 * ISLAND_SCALE, z: -14.2 * ISLAND_SCALE, s: 0.38, c: '#e2d4cc' },
  { x: -2.4 * ISLAND_SCALE, z: 1.5 * ISLAND_SCALE, s: 0.34, c: '#f5cbb2' },
  { x: 1.1 * ISLAND_SCALE, z: 1.6 * ISLAND_SCALE, s: 0.36, c: '#ebc0a8' },
  { x: -7.5 * ISLAND_SCALE, z: 15.2 * ISLAND_SCALE, s: 0.4, c: '#fce0c8' },
  { x: 8.2 * ISLAND_SCALE, z: 15.8 * ISLAND_SCALE, s: 0.44, c: '#e2d4cc' },
  { x: -14.5 * ISLAND_SCALE, z: -0.5 * ISLAND_SCALE, s: 0.38, c: '#f5cbb2' },
  { x: 14.8 * ISLAND_SCALE, z: -1.8 * ISLAND_SCALE, s: 0.42, c: '#ebc0a8' },
];

interface RoadSpec {
  pts: [number, number][];
  baseWidth: number;
  yOffset: number;
  startFlare?: number;
  endFlare?: number;
  startGlowFade?: number;
  endGlowFade?: number;
  tuckStart?: boolean;
  tuckEnd?: boolean;
  bridgeCauseway?: boolean;
  roundEnd?: boolean;
}

interface RoadBundle {
  deck: THREE.BufferGeometry;
  curb: THREE.BufferGeometry;
  goldStrip: THREE.BufferGeometry;
  goldGlow: THREE.BufferGeometry;
  dustSkirt: THREE.BufferGeometry;
}

// Unified flared dark-slate road builder matching Compass Plaza & Landing Pad
// Uses per-vertex terrain elevation + slope clearance (zero dirt clipping),
// optional elevated solid stone causeway bridging valleys, and optional rounded end apron
function createRoadBundle(spec: RoadSpec): RoadBundle {
  const {
    pts,
    baseWidth,
    yOffset,
    startFlare = 1.0,
    endFlare = 1.0,
    startGlowFade = 0.06,
    endGlowFade = 0.09,
    tuckStart = false,
    tuckEnd = false,
    bridgeCauseway = false,
    roundEnd = false,
  } = spec;

  const curve3 = new THREE.CatmullRomCurve3(
    pts.map(([x, z]) => new THREE.Vector3(x, getTerrainHeight(x, z) + yOffset, z))
  );
  const segs = 96;
  const smooth = THREE.MathUtils.smoothstep;

  const startY = getTerrainHeight(pts[0][0], pts[0][1]) + 0.14;
  const endPt = pts[pts.length - 1];
  const endY = getTerrainHeight(endPt[0], endPt[1]) + 0.1;

  const halfWidthAt = (t: number) => {
    const sF = 1 + (startFlare - 1) * Math.pow(1 - smooth(t, 0.0, 0.16), 1.6);
    const eF = 1 + (endFlare - 1) * Math.pow(smooth(t, 0.8, 1.0), 1.6);
    let hw = baseWidth * 0.5 * Math.max(sF, eF);
    if (roundEnd && t > 0.94) {
      const u = (t - 0.94) / 0.06;
      hw *= Math.sqrt(Math.max(0.08, 1 - u * u));
    }
    return hw;
  };

  const surfaceYAt = (vx: number, vz: number, t: number) => {
    const h = getTerrainHeight(vx, vz);
    const slope = Math.hypot(
      getTerrainHeight(vx + 0.5, vz) - getTerrainHeight(vx - 0.5, vz),
      getTerrainHeight(vx, vz + 0.5) - getTerrainHeight(vx, vz - 0.5)
    );
    const terrainSafeY = h + yOffset + Math.min(0.24, slope * 0.24);
    const bridgeY = bridgeCauseway ? THREE.MathUtils.lerp(startY, endY, smooth(t, 0.0, 1.0)) : -999;
    const base = bridgeCauseway ? Math.max(bridgeY, terrainSafeY) : terrainSafeY;
    const tuck =
      !bridgeCauseway
        ? (tuckStart ? (1 - smooth(t, 0.0, 0.04)) * 0.025 : 0) +
          (tuckEnd ? smooth(t, 0.96, 1.0) * 0.025 : 0)
        : 0;
    return { y: base - tuck, terrainH: h, gap: base - h };
  };

  const sampleRow = (t: number) => {
    const pt = curve3.getPoint(t);
    const tangent = curve3.getTangent(t).setY(0).normalize();
    const perp = new THREE.Vector3(-tangent.z, 0, tangent.x);
    const hw = halfWidthAt(t);
    return { x: pt.x, z: pt.z, perp, hw };
  };

  const rows = Array.from({ length: segs + 1 }, (_, i) => sampleRow(i / segs));

  // Helper to append a ribbon strip given lateral offsets & per-vertex callbacks
  const buildStrip = (
    offsetsFn: (hw: number) => number[],
    buildVert: (
      row: ReturnType<typeof sampleRow>,
      t: number,
      k: number,
      off: number
    ) => { vx: number; vy: number; vz: number; u: number; v: number; col: number[] }
  ) => {
    const pos: number[] = [];
    const uv: number[] = [];
    const col: number[] = [];
    const idx: number[] = [];
    const cols = offsetsFn(1).length;
    const colorLen = buildVert(rows[0], 0, 0, 0).col.length;

    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const row = rows[i];
      const offs = offsetsFn(row.hw);
      for (let k = 0; k < cols; k++) {
        const res = buildVert(row, t, k, offs[k]);
        pos.push(res.vx, res.vy, res.vz);
        uv.push(res.u, res.v);
        col.push(...res.col);
      }
    }
    for (let i = 0; i < segs; i++) {
      for (let k = 0; k < cols - 1; k++) {
        const a = i * cols + k;
        const b = a + 1;
        const c = (i + 1) * cols + k;
        const d = c + 1;
        idx.push(a, b, c, b, d, c);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, colorLen));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  };

  // 1. Crowned dark-slate roadway deck (5 vertices across to hug side slopes cleanly)
  const deck = buildStrip(
    (hw) => [-hw, -hw * 0.5, 0, hw * 0.5, hw],
    (row, t, k, off) => {
      const vx = row.x + row.perp.x * off;
      const vz = row.z + row.perp.z * off;
      const { y } = surfaceYAt(vx, vz, t);
      const crown = k === 2 ? 0.016 : k === 1 || k === 3 ? 0.01 : 0.0;
      const shade = k === 2 ? 1.0 : k === 1 || k === 3 ? 0.94 : 0.82;
      return { vx, vy: y + crown, vz, u: vx * 0.35, v: vz * 0.35, col: [shade, shade, shade] };
    }
  );

  // 2. Sculpted stone curbs flanking both flared edges (solid deep skirt walls on causeway bridge)
  const curbPos: number[] = [];
  const curbUv: number[] = [];
  const curbIdx: number[] = [];
  const curbWidth = 0.24;
  const curbHeight = 0.1;
  const skirtDrop = bridgeCauseway ? -0.85 : -0.22;
  const uCoords = [0, 0.3, 0.7, 1.0];
  for (const side of [1, -1] as const) {
    const base = curbPos.length / 3;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const row = rows[i];
      const endTaper = Math.min(1, t / 0.06, (1 - t) / 0.06);
      const h = curbHeight * endTaper;
      const ihw = row.hw + 0.01;
      const offs = [ihw - 0.04, ihw + 0.03, ihw + curbWidth - 0.05, ihw + curbWidth];
      const hs = [-0.07, h, h * 0.88, skirtDrop];
      for (let k = 0; k < 4; k++) {
        const vx = row.x + row.perp.x * side * offs[k];
        const vz = row.z + row.perp.z * side * offs[k];
        const edgeSample = surfaceYAt(
          row.x + row.perp.x * side * row.hw,
          row.z + row.perp.z * side * row.hw,
          t
        );
        const vy =
          k === 3 && bridgeCauseway
            ? Math.min(edgeSample.y + skirtDrop, edgeSample.terrainH - 0.18)
            : edgeSample.y + hs[k];
        curbPos.push(vx, vy, vz);
        curbUv.push(uCoords[k], t * 12);
      }
    }
    for (let i = 0; i < segs; i++) {
      for (let k = 0; k < 3; k++) {
        const a = base + i * 4 + k;
        const b = a + 1;
        const c = base + (i + 1) * 4 + k;
        const d = c + 1;
        if (side === 1) {
          curbIdx.push(a, b, c, b, d, c);
        } else {
          curbIdx.push(a, c, b, b, c, d);
        }
      }
    }
  }
  const curb = new THREE.BufferGeometry();
  curb.setAttribute('position', new THREE.Float32BufferAttribute(curbPos, 3));
  curb.setAttribute('uv', new THREE.Float32BufferAttribute(curbUv, 2));
  curb.setIndex(curbIdx);
  curb.computeVertexNormals();

  // 3. Refined golden energy inlay channels (center ribbon + twin edge pinstripes) with soft faded ends
  const appendInlay = (
    pos: number[],
    uv: number[],
    col: number[],
    idx: number[],
    centerOffFn: (hw: number) => number,
    halfRibbon: number,
    elev: number,
    peakAlpha: number
  ) => {
    const base = pos.length / 3;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const row = rows[i];
      const fadeIn = smooth(t, 0.0, startGlowFade);
      const fadeOut = 1 - smooth(t, 1 - endGlowFade, 1.0);
      const alpha = THREE.MathUtils.clamp(fadeIn * fadeOut * peakAlpha, 0, 1);
      const cOff = centerOffFn(row.hw);
      for (let k = 0; k < 2; k++) {
        const off = cOff + (k === 0 ? -halfRibbon : halfRibbon);
        const vx = row.x + row.perp.x * off;
        const vz = row.z + row.perp.z * off;
        const { y } = surfaceYAt(vx, vz, t);
        pos.push(vx, y + elev, vz);
        uv.push(k, t);
        col.push(1.0, 0.92, 0.72, alpha);
      }
    }
    for (let i = 0; i < segs; i++) {
      const a = base + i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  };

  const sPos: number[] = [];
  const sUv: number[] = [];
  const sCol: number[] = [];
  const sIdx: number[] = [];
  appendInlay(sPos, sUv, sCol, sIdx, () => 0, 0.12, 0.028, 1.0);
  appendInlay(sPos, sUv, sCol, sIdx, (hw) => -(hw - 0.14), 0.028, 0.018, 0.85);
  appendInlay(sPos, sUv, sCol, sIdx, (hw) => hw - 0.14, 0.028, 0.018, 0.85);
  const goldStrip = new THREE.BufferGeometry();
  goldStrip.setAttribute('position', new THREE.Float32BufferAttribute(sPos, 3));
  goldStrip.setAttribute('uv', new THREE.Float32BufferAttribute(sUv, 2));
  goldStrip.setAttribute('color', new THREE.Float32BufferAttribute(sCol, 4));
  goldStrip.setIndex(sIdx);
  goldStrip.computeVertexNormals();

  // Soft additive halo under center golden inlay channel
  const gPos: number[] = [];
  const gUv: number[] = [];
  const gCol: number[] = [];
  const gIdx: number[] = [];
  appendInlay(gPos, gUv, gCol, gIdx, () => 0, 0.34, 0.024, 0.72);
  const goldGlow = new THREE.BufferGeometry();
  goldGlow.setAttribute('position', new THREE.Float32BufferAttribute(gPos, 3));
  goldGlow.setAttribute('uv', new THREE.Float32BufferAttribute(gUv, 2));
  goldGlow.setAttribute('color', new THREE.Float32BufferAttribute(gCol, 4));
  goldGlow.setIndex(gIdx);
  goldGlow.computeVertexNormals();

  // 4. Thin Mars-soil grounding dust collar outside both curbs (suppressed mid-span on elevated bridge)
  const dPos: number[] = [];
  const dUv: number[] = [];
  const dCol: number[] = [];
  const dIdx: number[] = [];
  const outSteps = 4;
  const skirtSpan = 0.95;
  for (const side of [1, -1] as const) {
    const base = dPos.length / 3;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const row = rows[i];
      const endFade = Math.min(1, t / 0.08, (1 - t) / 0.08);
      for (let k = 0; k <= outSteps; k++) {
        const uOut = k / outSteps;
        const off = row.hw + curbWidth * 0.65 + uOut * skirtSpan;
        const vx = row.x + row.perp.x * side * off;
        const vz = row.z + row.perp.z * side * off;
        const { terrainH, gap } = surfaceYAt(vx, vz, t);
        const bridgeFade = bridgeCauseway ? 1 - smooth(gap, 0.25, 0.6) : 1.0;
        const macro =
          0.5 +
          0.23 * Math.sin(2.1 * vx + 0.85 * vz) +
          0.17 * Math.sin(2.8 * vz - 1.2 * vx) +
          0.1 * Math.cos(4.5 * vx + 3.1 * vz);
        const edge = Math.exp(-uOut * (3.2 - 1.3 * macro));
        const shade = 1 - 0.58 * edge;
        const light = Math.max(0.12, shade) * (0.34 + 0.26 * macro);
        const alpha = THREE.MathUtils.clamp(
          (0.2 + 0.18 * macro + 0.22 * edge) *
            (1 - smooth(uOut, 0.08, 1.0)) *
            endFade *
            bridgeFade *
            0.85,
          0,
          1
        );
        const vy = terrainH + 0.012 + edge * (0.016 + 0.024 * macro);
        dPos.push(vx, vy, vz);
        dUv.push(0.095 * vx + 0.064 * vz, 0.095 * vz - 0.064 * vx);
        dCol.push(light, light * (0.65 + 0.12 * macro), light * 0.55, alpha);
      }
    }
    const cols = outSteps + 1;
    for (let i = 0; i < segs; i++) {
      for (let k = 0; k < outSteps; k++) {
        const a = base + i * cols + k;
        const b = a + 1;
        const c = base + (i + 1) * cols + k;
        const d = c + 1;
        if (side === 1) {
          dIdx.push(a, b, c, b, d, c);
        } else {
          dIdx.push(a, c, b, b, c, d);
        }
      }
    }
  }
  const dustSkirt = new THREE.BufferGeometry();
  dustSkirt.setAttribute('position', new THREE.Float32BufferAttribute(dPos, 3));
  dustSkirt.setAttribute('uv', new THREE.Float32BufferAttribute(dUv, 2));
  dustSkirt.setAttribute('color', new THREE.Float32BufferAttribute(dCol, 4));
  dustSkirt.setIndex(dIdx);
  dustSkirt.computeVertexNormals();

  return { deck, curb, goldStrip, goldGlow, dustSkirt };
}

// Single-draw-call scatter & canyon mesa helpers
const TRAIL_EXCLUSION_SEGMENTS: [[number, number], [number, number]][] = [
  [[0, 21.45], [0, 13.35]],
  [[-4.12, 9.52], [-9.6, 11.15]],
  [[-9.6, 11.15], [-16.2, 12.65]],
  [[-16.2, 12.65], [-21.4, 12.55]],
  [[-21.4, 12.55], [-23.25, 10.65]],
  [[-2.42, 5.78], [-6.8, 1.2]],
  [[-6.8, 1.2], [-12.2, -3.5]],
  [[-12.2, -3.5], [-17.4, -7.2]],
  [[-17.4, -7.2], [-19.45, -9.15]],
  [[-19.45, -9.15], [-19.12, -11.35]],
  [[2.42, 5.78], [4.35, 2.35]],
  [[4.35, 2.35], [4.15, -1.25]],
  [[4.15, -1.25], [2.25, -3.95]],
  [[2.25, -3.95], [0.74, -6.12]],
  [[0.74, -16.95], [3.65, -20.95]],
  [[3.65, -20.95], [6.48, -23.08]],
  [[4.55, 9.15], [12.8, 8.65]],
  [[12.8, 8.65], [20.95, 7.15]],
];

const ZONE_CLEAR_RADII: Record<string, number> = {
  arrival: 5.8,
  hub: 5.6,
  trading: 7.6,
  booking: 7.4,
  pilot: 8.2,
  observatory: 7.0,
  studio: 6.0,
};

function pointToSegDist(px: number, pz: number, ax: number, az: number, bx: number, bz: number): number {
  const vx = bx - ax;
  const vz = bz - az;
  const len2 = vx * vx + vz * vz;
  const t = len2 > 0 ? Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / len2)) : 0;
  return Math.hypot(px - (ax + vx * t), pz - (az + vz * t));
}

// Smooth flattened sand-drift talus mound apron under mesa clusters
let cachedApronGeo: THREE.BufferGeometry | null = null;
function getApronGeo(): THREE.BufferGeometry {
  if (cachedApronGeo) return cachedApronGeo;
  const geo = new THREE.IcosahedronGeometry(1, 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    if (y > 0.45) pos.setY(i, 0.45 + (y - 0.45) * 0.28);
  }
  geo.computeVertexNormals();
  cachedApronGeo = geo;
  return cachedApronGeo;
}

// 19 layered canyon mesas built from 1 InstancedMesh draw call of real photogrammetry boulder-01.glb
function PhotogrammetryMesas() {
  const gltf = useGLTF(BOULDER_GLB_URL);
  const meshRef = useRef<THREE.InstancedMesh | null>(null);
  const apronGeo = useMemo(() => getApronGeo(), []);
  const groundTex = useMemo(() => getRockyTrailTextures(), []);

  const boulderMesh = useMemo(() => extractFirstMesh(gltf.scene), [gltf.scene]);
  const boulderMat = useMemo(
    () => clonePhotogrammetryMat(boulderMesh?.material, 1.35),
    [boulderMesh]
  );

  useEffect(() => {
    return () => {
      boulderMat.dispose();
    };
  }, [boulderMat]);

  const { tierInstances, aprons } = useMemo(() => {
    const tiers: {
      x: number;
      y: number;
      z: number;
      sx: number;
      sy: number;
      sz: number;
      rx: number;
      ry: number;
      rz: number;
      ci: number;
    }[] = [];
    const apr: {
      x: number;
      y: number;
      z: number;
      tiltX: number;
      tiltZ: number;
      scale: number;
      hasApron: boolean;
    }[] = [];

    for (const cluster of ROCK_CLUSTERS) {
      const { pos, scale, layers = 4, seed, lavenderBase } = cluster;
      const groundY = getTerrainHeight(pos[0], pos[2]);
      const hx = getTerrainHeight(pos[0] + 0.9, pos[2]) - getTerrainHeight(pos[0] - 0.9, pos[2]);
      const hz = getTerrainHeight(pos[0], pos[2] + 0.9) - getTerrainHeight(pos[0], pos[2] - 0.9);
      const tiltZ = -Math.atan2(hx, 1.8);
      const tiltX = Math.atan2(hz, 1.8);

      apr.push({
        x: pos[0],
        y: groundY - 0.15,
        z: pos[2],
        tiltX,
        tiltZ,
        scale,
        hasApron: Boolean(lavenderBase),
      });

      for (let i = 0; i < layers; i++) {
        const ratio = 1 - i * 0.16;
        const ox = Math.sin(seed * 3.1 + i * 1.9) * 0.18 * scale;
        const oz = Math.cos(seed * 2.4 + i * 2.3) * 0.18 * scale;
        // Solid vertical overlap (boulder-01 height = 0.98 * sy) so zero gaps ever appear between tiers
        tiers.push({
          x: pos[0] + ox,
          y: groundY - 0.12 + i * 0.50 * scale + 0.34 * scale,
          z: pos[2] + oz,
          sx: (2.15 * ratio + (i === 0 ? 0.35 : 0)) * scale,
          sy: 1.18 * scale,
          sz: (1.65 * ratio + Math.sin(seed + i) * 0.12) * scale,
          rx: Math.sin(seed * 1.7 + i * 2.1) * 0.08,
          ry: seed * 0.75 + i * 1.25,
          rz: Math.cos(seed * 1.3 + i * 1.6) * 0.08,
          ci: (i + seed) % 5,
        });
      }
    }
    return { tierInstances: tiers, aprons: apr };
  }, []);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const palette = [
      new THREE.Color('#ffbe9e'),
      new THREE.Color('#ffcca8'),
      new THREE.Color('#ffd9b8'),
      new THREE.Color('#f5ae8c'),
      new THREE.Color('#eba180'),
    ];
    for (let i = 0; i < tierInstances.length; i++) {
      const it = tierInstances[i];
      dummy.position.set(it.x, it.y, it.z);
      dummy.rotation.set(it.rx, it.ry, it.rz);
      dummy.scale.set(it.sx, it.sy, it.sz);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, palette[it.ci]);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [tierInstances]);

  if (!boulderMesh) return null;

  return (
    <group>
      {aprons.map((a, idx) => (
        <group key={`apron-${idx}`} position={[a.x, a.y, a.z]}>
          <ContactShadowDecal
            position={[0, 0.18, 0]}
            rotation={[a.tiltX, 0, a.tiltZ]}
            radiusX={2.05 * a.scale}
            radiusZ={1.85 * a.scale}
            opacity={0.32}
          />
          {a.hasApron && (
            <mesh
              position={[0, -0.04 * a.scale, 0]}
              scale={[1.55 * a.scale, 0.20 * a.scale, 1.42 * a.scale]}
              geometry={apronGeo}
              receiveShadow
            >
              <meshStandardMaterial
                color="#edb594"
                map={groundTex.map}
                normalMap={groundTex.normalMap}
                normalScale={ISLAND_NORMAL_055}
                roughnessMap={groundTex.roughnessMap}
                aoMap={groundTex.aoMap}
                aoMapIntensity={0.45}
                roughness={0.94}
                metalness={0}
                envMapIntensity={0.42}
              />
            </mesh>
          )}
        </group>
      ))}
      <instancedMesh
        ref={meshRef}
        args={[boulderMesh.geometry, boulderMat, tierInstances.length]}
        castShadow
        receiveShadow
        frustumCulled={false}
      />
    </group>
  );
}

// Scattered boulders (PEBBLES) + half-buried bedrock outcrops rendered as 1 InstancedMesh of boulder-01.glb
function PhotogrammetryBouldersAndOutcrops() {
  const gltf = useGLTF(BOULDER_GLB_URL);
  const meshRef = useRef<THREE.InstancedMesh | null>(null);
  const outcropCount = useMemo(() => (isMobileDevice() ? 14 : 24), []);

  const boulderMesh = useMemo(() => extractFirstMesh(gltf.scene), [gltf.scene]);
  const boulderMat = useMemo(
    () => clonePhotogrammetryMat(boulderMesh?.material, 1.3),
    [boulderMesh]
  );

  useEffect(() => {
    return () => {
      boulderMat.dispose();
    };
  }, [boulderMat]);

  const items = useMemo(() => {
    const list: {
      x: number;
      y: number;
      z: number;
      sx: number;
      sy: number;
      sz: number;
      rx: number;
      ry: number;
      rz: number;
      ci: number;
    }[] = [];

    // All 24 hero pebbles/boulders firmly embedded in the soil (never floating or showing open bottom)
    PEBBLES.forEach((p, idx) => {
      list.push({
        x: p.x,
        y: getTerrainHeight(p.x, p.z) + p.s * 0.04,
        z: p.z,
        sx: p.s * 1.25,
        sy: p.s * 0.92,
        sz: p.s * 1.05,
        rx: (idx % 3 - 1) * 0.08,
        ry: idx * 1.1,
        rz: ((idx * 7) % 5 - 2) * 0.06,
        ci: idx % 4,
      });
    });

    // Half-buried flat craggy bedrock outcrops across open plains
    let seed = 4427;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    const isClear = (x: number, z: number, radius: number) => {
      const ang = Math.atan2(z, x);
      const maxR = getIslandRadiusAtAngle(ang) - 3.6 * ISLAND_SCALE;
      if (Math.hypot(x, z) > maxR) return false;
      for (const zone of ZONES) {
        const cr = (ZONE_CLEAR_RADII[zone.id] ?? 6.5) + radius * 0.7;
        if (Math.hypot(x - zone.position[0], z - zone.position[2]) < cr) return false;
      }
      for (const [[ax, az], [bx, bz]] of TRAIL_EXCLUSION_SEGMENTS) {
        if (pointToSegDist(x, z, ax, az, bx, bz) < 2.6 + radius * 0.8) return false;
      }
      for (const c of MOON_CRATERS) {
        if (Math.hypot(x - c.x, z - c.z) < c.r * 1.65 + radius) return false;
      }
      return true;
    };

    let added = 0;
    let attempts = 0;
    while (added < outcropCount && attempts < outcropCount * 28) {
      attempts++;
      const a = rand() * Math.PI * 2;
      const r = Math.sqrt(rand()) * (getIslandRadiusAtAngle(a) - 4.0 * ISLAND_SCALE);
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const base = 0.85 + rand() * 0.92;
      if (!isClear(x, z, base * 1.15)) continue;
      const hx = getTerrainHeight(x + 0.8, z) - getTerrainHeight(x - 0.8, z);
      const hz = getTerrainHeight(x, z + 0.8) - getTerrainHeight(x, z - 0.8);
      const tiltZ = -Math.atan2(hx, 1.6);
      const tiltX = Math.atan2(hz, 1.6);
      const sy = 0.42 + rand() * 0.26;
      list.push({
        x,
        y: getTerrainHeight(x, z) - sy * 0.26,
        z,
        sx: base * (0.9 + rand() * 0.55),
        sy,
        sz: base * (0.76 + rand() * 0.5),
        rx: tiltX + (rand() - 0.5) * 0.08,
        ry: rand() * Math.PI * 2,
        rz: tiltZ + (rand() - 0.5) * 0.08,
        ci: Math.floor(rand() * 4),
      });
      added++;
    }
    return list;
  }, [outcropCount]);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const palette = [
      new THREE.Color('#ffcbb0'),
      new THREE.Color('#ffe0c8'),
      new THREE.Color('#eec4ae'),
      new THREE.Color('#f5b89a'),
    ];
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      dummy.position.set(it.x, it.y, it.z);
      dummy.rotation.set(it.rx, it.ry, it.rz);
      dummy.scale.set(it.sx, it.sy, it.sz);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, palette[it.ci]);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [items]);

  if (!boulderMesh) return null;

  return (
    <instancedMesh
      ref={meshRef}
      args={[boulderMesh.geometry, boulderMat, items.length]}
      castShadow
      receiveShadow
      frustumCulled={false}
    />
  );
}

// 5 real photogrammetry Namaqualand desert stone shapes scattered around mesas & plains
function PhotogrammetryTalusStones() {
  const gltf = useGLTF(STONES_GLB_URL);
  const meshRefs = useRef<(THREE.InstancedMesh | null)[]>([]);
  const count = useMemo(() => (isMobileDevice() ? 55 : 100), []);

  const stoneMeshes = useMemo(
    () => extractNamedMeshes(gltf.scene, ['stone_a', 'stone_b', 'stone_c', 'stone_d', 'stone_e']),
    [gltf.scene]
  );
  const sharedMat = useMemo(
    () => clonePhotogrammetryMat(stoneMeshes[0]?.material, 1.15),
    [stoneMeshes]
  );

  useEffect(() => {
    return () => {
      sharedMat.dispose();
    };
  }, [sharedMat]);

  const buckets = useMemo(() => {
    const nShapes = Math.max(1, stoneMeshes.length);
    const out: {
      x: number;
      y: number;
      z: number;
      sx: number;
      sy: number;
      sz: number;
      rx: number;
      ry: number;
      rz: number;
      ci: number;
    }[][] = Array.from({ length: nShapes }, () => []);

    let seed = 9091;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    const isClear = (x: number, z: number) => {
      const ang = Math.atan2(z, x);
      const maxR = getIslandRadiusAtAngle(ang) - 2.4 * ISLAND_SCALE;
      if (Math.hypot(x, z) > maxR) return false;
      for (const zone of ZONES) {
        const cr = ZONE_CLEAR_RADII[zone.id] ?? 6.5;
        if (Math.hypot(x - zone.position[0], z - zone.position[2]) < cr) return false;
      }
      for (const [[ax, az], [bx, bz]] of TRAIL_EXCLUSION_SEGMENTS) {
        if (pointToSegDist(x, z, ax, az, bx, bz) < 2.15) return false;
      }
      return true;
    };

    const mesaTarget = Math.floor(count * 0.65);
    let total = 0;
    let attempts = 0;
    while (total < count && attempts < count * 18) {
      attempts++;
      let x = 0;
      let z = 0;
      if (total < mesaTarget) {
        const mesa = ROCK_CLUSTERS[Math.floor(rand() * ROCK_CLUSTERS.length)];
        const a = rand() * Math.PI * 2;
        const dist = (2.1 + rand() * 3.1) * mesa.scale;
        x = mesa.pos[0] + Math.cos(a) * dist;
        z = mesa.pos[2] + Math.sin(a) * dist;
      } else {
        const a = rand() * Math.PI * 2;
        const r = Math.sqrt(rand()) * (getIslandRadiusAtAngle(a) - 3.2 * ISLAND_SCALE);
        x = Math.cos(a) * r;
        z = Math.sin(a) * r;
      }
      if (!isClear(x, z)) continue;
      const base = 0.28 + Math.pow(rand(), 1.6) * 0.56;
      const bucketIdx = total % nShapes;
      out[bucketIdx].push({
        x,
        y: getTerrainHeight(x, z) + base * 0.04,
        z,
        sx: base * (0.9 + rand() * 0.4),
        sy: base * (0.9 + rand() * 0.35),
        sz: base * (0.9 + rand() * 0.4),
        rx: (rand() - 0.5) * 0.22,
        ry: rand() * Math.PI * 2,
        rz: (rand() - 0.5) * 0.22,
        ci: Math.floor(rand() * 4),
      });
      total++;
    }
    return out;
  }, [count, stoneMeshes.length]);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const palette = [
      new THREE.Color('#f5cbb4'),
      new THREE.Color('#ffe0c8'),
      new THREE.Color('#e6c6b4'),
      new THREE.Color('#f0bfa4'),
    ];
    buckets.forEach((items, bIdx) => {
      const mesh = meshRefs.current[bIdx];
      if (!mesh) return;
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        dummy.position.set(it.x, it.y, it.z);
        dummy.rotation.set(it.rx, it.ry, it.rz);
        dummy.scale.set(it.sx, it.sy, it.sz);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        mesh.setColorAt(i, palette[it.ci]);
      }
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    });
  }, [buckets]);

  if (stoneMeshes.length === 0) return null;

  return (
    <group>
      {stoneMeshes.map((m, idx) => {
        const items = buckets[idx];
        if (!items || items.length === 0) return null;
        return (
          <instancedMesh
            key={m.name || idx}
            ref={(el) => {
              meshRefs.current[idx] = el;
            }}
            args={[m.geometry, sharedMat, items.length]}
            receiveShadow
            frustumCulled={false}
          />
        );
      })}
    </group>
  );
}

const HERO_DESERT_BUSH_COORDS: [number, number][] = [
  [-5.2, 20.4], [5.4, 21.0], [-7.4, 13.8], [7.2, 13.5], [-13.5, 11.4],
  [13.4, 11.2], [-18.2, 5.2], [17.2, 2.0], [-10.8, 1.4], [10.4, -0.8],
  [-14.8, -5.2], [14.2, -7.8], [-6.8, -11.4], [8.8, -12.8], [-3.8, -17.5],
  [12.2, -16.8], [-22.4, -6.5], [22.2, 4.2],
];

// Real Poly Haven photogrammetry Wild Rooibos desert shrubs (4 instanced variants)
function PhotogrammetryDesertBushes() {
  const gltf = useGLTF(DESERT_BUSHES_GLB_URL);
  const meshRefs = useRef<(THREE.InstancedMesh | null)[]>([]);
  const isMobile = useMemo(() => isMobileDevice(), []);
  const extraCount = isMobile ? 8 : 14;
  const foliageUniforms = useMemo(() => ({ uTime: { value: 0 } }), []);

  const bushMeshes = useMemo(
    () => extractNamedMeshes(gltf.scene, ['bush_a', 'bush_b', 'bush_c', 'bush_d']),
    [gltf.scene]
  );
  const sharedMat = useMemo(
    () => cloneFoliageMat(bushMeshes[0]?.material, foliageUniforms),
    [bushMeshes, foliageUniforms]
  );

  useFrame((state) => {
    foliageUniforms.uTime.value = state.clock.elapsedTime % 1800;
  });

  useEffect(() => {
    return () => {
      sharedMat.dispose();
    };
  }, [sharedMat]);

  const buckets = useMemo(() => {
    const nShapes = Math.max(1, bushMeshes.length);
    const out: {
      x: number;
      y: number;
      z: number;
      sx: number;
      sy: number;
      sz: number;
      rx: number;
      ry: number;
      rz: number;
      ci: number;
    }[][] = Array.from({ length: nShapes }, () => []);

    const pushBush = (x: number, z: number, scale: number, rotY: number, bucketIdx: number, ci: number) => {
      const hx = getTerrainHeight(x + 0.6, z) - getTerrainHeight(x - 0.6, z);
      const hz = getTerrainHeight(x, z + 0.6) - getTerrainHeight(x, z - 0.6);
      const tiltZ = -Math.atan2(hx, 1.2) * 0.6;
      const tiltX = Math.atan2(hz, 1.2) * 0.6;
      // Bias toward lighter bush_b/c/d variants (~1 in 6 uses hero bush_a 5K tris)
      const targetBucket = bucketIdx % 6 === 0 ? 0 : 1 + (bucketIdx % Math.max(1, nShapes - 1));
      out[targetBucket].push({
        x,
        y: getTerrainHeight(x, z) - 0.04,
        z,
        sx: scale,
        sy: scale * (0.94 + (ci % 3) * 0.06),
        sz: scale,
        rx: tiltX,
        ry: rotY,
        rz: tiltZ,
        ci,
      });
    };

    // 1. Hero trail/rock-edge positions replacing the 18 old cone grass tufts
    HERO_DESERT_BUSH_COORDS.forEach(([gx, gz], idx) => {
      const x = gx * ISLAND_SCALE;
      const z = gz * ISLAND_SCALE;
      const scale = 1.95 + ((idx * 37) % 100) / 100 * 0.75;
      pushBush(x, z, scale, idx * 1.13, idx, idx % 4);
    });

    // 2. Deterministic scatter tucked near mesas (~70%) and open desert flats (~30%)
    let seed = 6217;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    const isClear = (x: number, z: number) => {
      const ang = Math.atan2(z, x);
      const maxR = getIslandRadiusAtAngle(ang) - 2.6 * ISLAND_SCALE;
      if (Math.hypot(x, z) > maxR) return false;
      for (const zone of ZONES) {
        const cr = (ZONE_CLEAR_RADII[zone.id] ?? 6.5) + 0.4;
        if (Math.hypot(x - zone.position[0], z - zone.position[2]) < cr) return false;
      }
      for (const [[ax, az], [bx, bz]] of TRAIL_EXCLUSION_SEGMENTS) {
        if (pointToSegDist(x, z, ax, az, bx, bz) < 2.3) return false;
      }
      for (const c of MOON_CRATERS) {
        if (Math.hypot(x - c.x, z - c.z) < c.r * 1.45) return false;
      }
      return true;
    };

    const mesaTarget = Math.floor(extraCount * 0.7);
    let added = 0;
    let attempts = 0;
    while (added < extraCount && attempts < extraCount * 24) {
      attempts++;
      let x = 0;
      let z = 0;
      if (added < mesaTarget) {
        const mesa = ROCK_CLUSTERS[Math.floor(rand() * ROCK_CLUSTERS.length)];
        const a = rand() * Math.PI * 2;
        const dist = (2.2 + rand() * 2.6) * mesa.scale;
        x = mesa.pos[0] + Math.cos(a) * dist;
        z = mesa.pos[2] + Math.sin(a) * dist;
      } else {
        const a = rand() * Math.PI * 2;
        const r = Math.sqrt(rand()) * (getIslandRadiusAtAngle(a) - 3.6 * ISLAND_SCALE);
        x = Math.cos(a) * r;
        z = Math.sin(a) * r;
      }
      if (!isClear(x, z)) continue;
      const scale = 1.85 + rand() * 0.95;
      pushBush(x, z, scale, rand() * Math.PI * 2, added + 1, Math.floor(rand() * 4));
      added++;
    }
    return out;
  }, [extraCount, bushMeshes.length]);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const palette = [
      new THREE.Color('#eef7de'),
      new THREE.Color('#e4ecc6'),
      new THREE.Color('#d2e4ba'),
      new THREE.Color('#ece5c6'),
    ];
    buckets.forEach((items, bIdx) => {
      const mesh = meshRefs.current[bIdx];
      if (!mesh) return;
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        dummy.position.set(it.x, it.y, it.z);
        dummy.rotation.set(it.rx, it.ry, it.rz);
        dummy.scale.set(it.sx, it.sy, it.sz);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        mesh.setColorAt(i, palette[it.ci]);
      }
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    });
  }, [buckets]);

  if (bushMeshes.length === 0) return null;

  return (
    <group>
      {bushMeshes.map((m, idx) => {
        const items = buckets[idx];
        if (!items || items.length === 0) return null;
        return (
          <instancedMesh
            key={m.name || idx}
            ref={(el) => {
              meshRefs.current[idx] = el;
            }}
            args={[m.geometry, sharedMat, items.length]}
            castShadow={!isMobile}
            receiveShadow
            frustumCulled={false}
          />
        );
      })}
    </group>
  );
}

const WIND_VEIL_VERT = /* glsl */ `
  varying vec3 vPos;
  varying vec3 vNormal;
  void main() {
    vPos = position;
    vNormal = normalize(normal);
    vec3 displaced = position + vec3(0.0, 0.045, 0.0);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
  }
`;

const WIND_VEIL_FRAG = /* glsl */ `
  uniform float uTime;
  varying vec3 vPos;
  varying vec3 vNormal;

  float hash21(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.23);
    return fract(p.x * p.y);
  }

  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    // Quintic C2-continuous smoothstep eliminates coarse grid kinks
    vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    return mix(
      mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
      mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.52;
    for (int i = 0; i < 4; i++) {
      v += a * vnoise(p);
      p = p * 1.98 + vec2(17.1, 31.7);
      a *= 0.48;
    }
    return v;
  }

  float zoneMask(vec2 xz, vec2 center, float innerR, float outerR) {
    return mix(0.14, 1.0, smoothstep(innerR, outerR, length(xz - center)));
  }

  void main() {
    vec2 windDir = normalize(vec2(0.92, 0.36));
    vec2 windPerp = vec2(-windDir.y, windDir.x);

    float along = dot(vPos.xz, windDir);
    float across = dot(vPos.xz, windPerp);

    // Gentle multi-wave meander & double domain warp for silky atmospheric sand drift
    float meander = sin(along * 0.055 - uTime * 0.18) * 1.6 + cos(along * 0.032 + uTime * 0.11) * 0.9;
    vec2 broadUV = vec2(along * 0.036 - uTime * 0.21, (across + meander) * 0.105);
    float warp1 = fbm(broadUV * 0.65 + vec2(-uTime * 0.07, 1.9));
    float warp2 = fbm(broadUV * 0.9 + vec2(warp1 * 0.65, -uTime * 0.05));
    float broad = pow(smoothstep(0.26, 0.92, fbm(broadUV + vec2(warp1 * 1.05 + warp2 * 0.35, warp1 * 0.55))), 1.55);

    vec2 fineUV = vec2(along * 0.068 - uTime * 0.36, (across + meander * 0.7) * 0.19 + 5.2);
    float fine = pow(smoothstep(0.32, 0.94, fbm(fineUV + vec2(warp1 * 0.6, -warp1 * 0.4))), 1.75);

    // Softly fade near island cliff rim and around every architecture zone so dust hugs open desert
    float edgeMask = smoothstep(-0.25, 0.55, vPos.y) * smoothstep(37.5, 29.5, length(vPos.xz));
    float mask = edgeMask
      * zoneMask(vPos.xz, vec2(0.0, 25.9), 4.0, 7.6)      // Landing Pad
      * zoneMask(vPos.xz, vec2(0.0, 9.18), 3.8, 7.2)      // Compass Plaza
      * zoneMask(vPos.xz, vec2(-23.38, 7.7), 5.2, 9.2)    // Orbi Trade
      * zoneMask(vPos.xz, vec2(22.94, 4.74), 5.2, 9.4)    // Booka Pavilion
      * zoneMask(vPos.xz, vec2(-19.54, -15.98), 5.8, 9.8) // 14daypilot Airfield
      * zoneMask(vPos.xz, vec2(0.74, -11.54), 5.0, 8.6)   // Observatory
      * zoneMask(vPos.xz, vec2(7.1, -27.38), 4.2, 7.8);   // Designer Studio

    // Physically grounded linear Mars-dust tint lit by the golden-hour sun
    float sunLit = clamp(dot(normalize(vNormal), normalize(vec3(44.0, 25.0, 24.0))) * 0.5 + 0.5, 0.0, 1.0);
    vec3 col = mix(vec3(0.36, 0.19, 0.12), vec3(0.66, 0.42, 0.26), sunLit * 0.8 + fine * 0.2);

    float alpha = clamp((broad * 0.095 + fine * 0.05) * mask, 0.0, 0.135);
    if (alpha < 0.002) discard;
    gl_FragColor = vec4(col, alpha);
  }
`;

// 12 sculpted 3D Moon / Mars impact craters strictly on flat open ground (zero steep-slope slits)
const MOON_CRATERS: { x: number; z: number; r: number; d: number }[] = [
  { x: -9.2, z: 21.5, r: 1.55, d: 1.0 },
  { x: 8.8, z: 20.8, r: 1.75, d: 1.1 },
  { x: -13.5, z: 16.5, r: 1.35, d: 0.9 },
  { x: 12.8, z: 15.8, r: 1.85, d: 1.1 },
  { x: -10.8, z: 15.2, r: 1.2, d: 0.85 },
  { x: 10.5, z: 12.2, r: 1.45, d: 0.95 },
  { x: -18.8, z: 16.8, r: 1.65, d: 1.0 },
  { x: 19.2, z: 14.5, r: 1.9, d: 1.1 },
  { x: -16.2, z: -1.8, r: 1.5, d: 0.95 },
  { x: 13.2, z: -3.5, r: 2.05, d: 1.15 },
  { x: 17.8, z: -6.2, r: 1.3, d: 0.85 },
  { x: 18.6, z: -14.8, r: 1.6, d: 1.0 },
];

let cachedCraterGeo: THREE.BufferGeometry | null = null;
function getMoonCraterGeo(): THREE.BufferGeometry {
  if (cachedCraterGeo) return cachedCraterGeo;
  const profile = [
    new THREE.Vector2(0.0, -0.14),
    new THREE.Vector2(0.32, -0.12),
    new THREE.Vector2(0.58, -0.05),
    new THREE.Vector2(0.76, 0.1),
    new THREE.Vector2(0.92, 0.21),
    new THREE.Vector2(1.08, 0.16),
    new THREE.Vector2(1.24, 0.04),
    new THREE.Vector2(1.42, -0.24),
  ];
  const geo = new THREE.LatheGeometry(profile, 32);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  const colors: number[] = [];
  const innerDark = new THREE.Color('#b87d66');
  const sunlitLip = new THREE.Color('#ffe5cf');
  const outerBlend = new THREE.Color('#ffe0c8');
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    const z = pos.getZ(i);
    const rad = Math.hypot(x, z);
    const ang = Math.atan2(z, x);
    // Mild organic lumpiness along rim & bowl
    const wobble = 1 + (Math.sin(ang * 3 + 0.6) * 0.055 + Math.cos(ang * 5 - 1.1) * 0.035) * Math.min(1, rad);
    x *= wobble;
    const nz = z * wobble;
    if (rad > 0.65 && rad < 1.18) {
      y += Math.sin(ang * 4 + 0.9) * 0.032 + Math.cos(ang * 6) * 0.018;
    }
    pos.setXYZ(i, x, y, nz);
    uv.setXY(i, x * 0.14, nz * 0.14);

    // Blend vertex colors: soft dusty bowl -> sunlit raised lip -> outer rammed earth
    if (rad < 0.72) {
      tmp.copy(innerDark).lerp(sunlitLip, Math.pow(rad / 0.72, 1.8) * 0.7);
    } else if (rad < 1.0) {
      tmp.copy(innerDark).lerp(sunlitLip, 0.7 + ((rad - 0.72) / 0.28) * 0.3);
    } else {
      tmp.copy(sunlitLip).lerp(outerBlend, Math.min(1, (rad - 1.0) / 0.38));
    }
    colors.push(tmp.r, tmp.g, tmp.b);
  }
  uv.needsUpdate = true;
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  cachedCraterGeo = geo;
  return cachedCraterGeo;
}

export function FloatingIsland() {
  const groundTex = useMemo(() => getRockyTrailTextures(), []);
  const slateTex = useMemo(() => getSlateTextures(), []);
  const stoneTex = useMemo(() => getStoneBrickTextures(), []);
  const craterGeo = useMemo(() => getMoonCraterGeo(), []);
  const trailCoreMats = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  const trailGlowMats = useRef<(THREE.MeshBasicMaterial | null)[]>([]);

  // Main terrain PBR material with anti-tiling macro variation + close-up micro-detail grit
  const terrainMat = useMemo(() => {
    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      color: '#ffdcc4',
      map: groundTex.map,
      normalMap: groundTex.normalMap,
      normalScale: ISLAND_NORMAL_160,
      roughnessMap: groundTex.roughnessMap,
      aoMap: groundTex.aoMap,
      aoMapIntensity: 0.82,
      roughness: 0.92,
      metalness: 0.02,
      envMapIntensity: 0.42,
    });
    mat.customProgramCacheKey = () => 'mars-terrain-macro-detail-v1';
    mat.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>\nvarying vec2 vTerrainXZ;`
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>\nvTerrainXZ = position.xz;`
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
varying vec2 vTerrainXZ;
float tHash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}
float tNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(tHash(i), tHash(i + vec2(1.0, 0.0)), u.x),
    mix(tHash(i + vec2(0.0, 1.0)), tHash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}
float tFbm(vec2 p) {
  return tNoise(p) * 0.65 + tNoise(p * 2.07 + vec2(4.1, 1.7)) * 0.35;
}`
        )
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
float tMacro1 = tFbm(vTerrainXZ * 0.032 + vec2(3.1, 7.4));
float tMacro2 = tNoise(vTerrainXZ * 0.085 - vec2(5.2, 2.8));
float tMacroBlend = clamp(tMacro1 * 0.65 + tMacro2 * 0.35, 0.0, 1.0);
diffuseColor.rgb *= mix(vec3(0.86, 0.83, 0.80), vec3(1.09, 1.03, 0.95), tMacroBlend);
float tNearFade = smoothstep(26.0, 5.5, length(vViewPosition));
float tGrit = (tNoise(vTerrainXZ * 2.1) * 0.6 + tNoise(vTerrainXZ * 5.2) * 0.4) - 0.5;
diffuseColor.rgb *= 1.0 + tGrit * 0.15 * tNearFade;`
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
roughnessFactor = clamp(roughnessFactor + (tMacro2 - 0.5) * 0.12 - tGrit * 0.09 * tNearFade, 0.55, 1.0);`
        );
    };
    return mat;
  }, [groundTex]);

  useEffect(() => {
    return () => {
      terrainMat.dispose();
    };
  }, [terrainMat]);

  const windVeilMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: WIND_VEIL_VERT,
        fragmentShader: WIND_VEIL_FRAG,
        uniforms: {
          uTime: { value: 0 },
        },
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    []
  );

  useEffect(() => {
    return () => {
      windVeilMat.dispose();
    };
  }, [windVeilMat]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    windVeilMat.uniforms.uTime.value = t;
    trailCoreMats.current.forEach((m, i) => {
      if (m) m.emissiveIntensity = 1.24 + Math.sin(t * 2.2 + i * 0.9) * 0.24;
    });
    trailGlowMats.current.forEach((m, i) => {
      if (m) m.opacity = 0.24 + Math.sin(t * 2.2 + i * 0.9) * 0.08;
    });
  });

  // Construct organic multi-ring top terrain + tapered rocky floating underside with clean UVs
  const { topGeometry, bottomGeometry } = useMemo(() => {
    const radialSegs = 96;
    const rings = 34;

    // Top surface geometry
    const topPos: number[] = [0, getTerrainHeight(0, 0), 0];
    const topUvs: number[] = [0, 0];
    const topColors: number[] = [];
    const topIndices: number[] = [];

    const peachColor = new THREE.Color('#ffe0c8');
    const warmSand = new THREE.Color('#f7cba8');
    const ridgeCoral = new THREE.Color('#eeb692');
    const edgeDust = new THREE.Color('#daa68c');
    const tmpColor = new THREE.Color();

    topColors.push(peachColor.r, peachColor.g, peachColor.b);

    for (let r = 1; r <= rings; r++) {
      const frac = r / rings;
      for (let a = 0; a < radialSegs; a++) {
        const theta = (a / radialSegs) * Math.PI * 2;
        const maxR = getIslandRadiusAtAngle(theta);
        const rad = maxR * frac;
        const x = Math.cos(theta) * rad;
        const z = Math.sin(theta) * rad;
        let y = getTerrainHeight(x, z);
        if (frac > 0.92) {
          y -= (frac - 0.92) * 14.0;
        }
        topPos.push(x, y, z);
        topUvs.push(x * 0.055, z * 0.055);

        // Subtle vertex color modulation for warm Martian dunes & dusty cliff edges
        const elev = Math.max(0, Math.min(1, y / 4.2));
        tmpColor.copy(peachColor).lerp(warmSand, Math.sin(x * 0.2) * 0.25 + 0.25);
        tmpColor.lerp(ridgeCoral, elev * 0.45);
        const edgeMix = frac > 0.86 ? (frac - 0.86) / 0.14 : 0;
        tmpColor.lerp(edgeDust, edgeMix * 0.28);
        topColors.push(tmpColor.r, tmpColor.g, tmpColor.b);
      }
    }

    for (let a = 0; a < radialSegs; a++) {
      const next = (a + 1) % radialSegs;
      topIndices.push(0, 1 + next, 1 + a);
    }

    for (let r = 1; r < rings; r++) {
      const ringStart = 1 + (r - 1) * radialSegs;
      const nextStart = 1 + r * radialSegs;
      for (let a = 0; a < radialSegs; a++) {
        const next = (a + 1) % radialSegs;
        topIndices.push(
          ringStart + a,
          ringStart + next,
          nextStart + a,
          ringStart + next,
          nextStart + next,
          nextStart + a
        );
      }
    }

    const tGeo = new THREE.BufferGeometry();
    tGeo.setAttribute('position', new THREE.Float32BufferAttribute(topPos, 3));
    tGeo.setAttribute('uv', new THREE.Float32BufferAttribute(topUvs, 2));
    tGeo.setAttribute('color', new THREE.Float32BufferAttribute(topColors, 3));
    tGeo.setIndex(topIndices);
    tGeo.computeVertexNormals();

    // Underside tapered rock cone with cylindrical UVs
    const bRings = 10;
    const bPos: number[] = [];
    const bUvs: number[] = [];
    const bColors: number[] = [];
    const bIndices: number[] = [];
    const underTop = new THREE.Color('#eb9c86');
    const underDeep = new THREE.Color('#9a7294');

    for (let r = 0; r <= bRings; r++) {
      const t = r / bRings;
      const taper = Math.pow(1 - t, 0.72);
      const yBase = -1.2 - t * 15.0;
      for (let a = 0; a < radialSegs; a++) {
        const theta = (a / radialSegs) * Math.PI * 2;
        const maxR = getIslandRadiusAtAngle(theta) * (0.985 + Math.sin(theta * 5 + t * 4) * 0.03);
        const rad = maxR * taper;
        const crag = Math.sin(theta * 7 + t * 6.5) * 0.45 * (1 - t);
        const x = Math.cos(theta) * rad;
        const z = Math.sin(theta) * rad;
        const y = yBase + crag + (r === 0 ? getTerrainHeight(x, z) * 0.15 : 0);
        bPos.push(x, y, z);
        bUvs.push((a / radialSegs) * 4, t * 2);

        tmpColor.copy(underTop).lerp(underDeep, t * 0.85);
        bColors.push(tmpColor.r, tmpColor.g, tmpColor.b);
      }
    }

    const bottomApexIdx = bPos.length / 3;
    bPos.push(0, -18.0, 0);
    bUvs.push(0.5, 2);
    bColors.push(underDeep.r, underDeep.g, underDeep.b);

    for (let r = 0; r < bRings; r++) {
      const start = r * radialSegs;
      const next = (r + 1) * radialSegs;
      for (let a = 0; a < radialSegs; a++) {
        const n = (a + 1) % radialSegs;
        bIndices.push(start + a, start + n, next + a, start + n, next + n, next + a);
      }
    }
    const lastRing = bRings * radialSegs;
    for (let a = 0; a < radialSegs; a++) {
      const n = (a + 1) % radialSegs;
      bIndices.push(lastRing + a, lastRing + n, bottomApexIdx);
    }

    const bGeo = new THREE.BufferGeometry();
    bGeo.setAttribute('position', new THREE.Float32BufferAttribute(bPos, 3));
    bGeo.setAttribute('uv', new THREE.Float32BufferAttribute(bUvs, 2));
    bGeo.setAttribute('color', new THREE.Float32BufferAttribute(bColors, 3));
    bGeo.setIndex(bIndices);
    bGeo.computeVertexNormals();

    return { topGeometry: tGeo, bottomGeometry: bGeo };
  }, []);

  // Dark-slate & golden-inlay flared roadways harmonized with Landing Pad & Compass Plaza
  const trails = useMemo<RoadBundle[]>(() => {
    const specs: RoadSpec[] = [
      // T0: Landing Pad -> Compass Plaza (tucked cleanly into both rims)
      {
        pts: [
          [0, 21.45],
          [0, 17.4],
          [0, 13.35],
        ],
        baseWidth: 1.6,
        yOffset: 0.08,
        startFlare: 1.16,
        endFlare: 1.16,
      },
      // T1: Compass Plaza West -> Orbi Trade open front plaza (clears TechPod #2 & coin pedestal)
      {
        pts: [
          [-4.12, 9.52],
          [-9.6, 11.15],
          [-16.2, 12.65],
          [-21.4, 12.55],
          [-23.25, 10.65],
        ],
        baseWidth: 1.5,
        yOffset: 0.09,
        startFlare: 1.16,
        endFlare: 1.24,
        endGlowFade: 0.18,
        roundEnd: true,
      },
      // T2: Compass Plaza NW -> 14daypilot Airfield apron center (perpendicular tucked entry)
      {
        pts: [
          [-2.42, 5.78],
          [-6.8, 1.2],
          [-12.2, -3.5],
          [-17.4, -7.2],
          [-19.45, -9.15],
          [-19.12, -11.35],
        ],
        baseWidth: 1.48,
        yOffset: 0.1,
        startFlare: 1.16,
        endFlare: 1.18,
        endGlowFade: 0.16,
        tuckEnd: true,
      },
      // T3: Compass Plaza NE -> Observatory open South gate (graceful S-curve, tucked under stone rim)
      {
        pts: [
          [2.42, 5.78],
          [4.35, 2.35],
          [4.15, -1.25],
          [2.25, -3.95],
          [0.74, -6.12],
        ],
        baseWidth: 1.46,
        yOffset: 0.11,
        startFlare: 1.16,
        endFlare: 1.18,
        tuckEnd: true,
      },
      // T4: Observatory North gate -> Designer Studio wooden stairs (elevated solid stone causeway bridging valley)
      {
        pts: [
          [0.74, -16.95],
          [1.65, -18.85],
          [3.65, -20.95],
          [5.45, -22.25],
          [6.48, -23.08],
        ],
        baseWidth: 1.42,
        yOffset: 0.12,
        startFlare: 1.16,
        endFlare: 1.18,
        endGlowFade: 0.14,
        bridgeCauseway: true,
      },
    ];

    return specs.map(createRoadBundle);
  }, []);

  useEffect(() => {
    return () => {
      trails.forEach((tr) => {
        tr.deck.dispose();
        tr.curb.dispose();
        tr.goldStrip.dispose();
        tr.goldGlow.dispose();
        tr.dustSkirt.dispose();
      });
    };
  }, [trails]);

  // Extended curved slate stepping stones from Compass Plaza East rim right into Booka courtyard
  const steppingStones = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(4.55, 0, 9.15),
      new THREE.Vector3(9.4, 0, 9.1),
      new THREE.Vector3(14.8, 0, 8.35),
      new THREE.Vector3(18.6, 0, 7.65),
      new THREE.Vector3(20.95, 0, 7.15),
    ]);
    const count = 15;
    const pts: {
      x: number;
      z: number;
      rotY: number;
      tiltX: number;
      tiltZ: number;
      w: number;
      l: number;
    }[] = [];
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const p = curve.getPoint(t);
      const tan = curve.getTangent(t);
      const jitter = Math.sin(i * 4.7) * 0.06;
      const baseW = i === count - 1 ? 1.65 : i === count - 2 ? 1.38 : 1.12 + (i % 3) * 0.06;
      const baseL = i >= count - 2 ? 0.86 : 0.68 + ((i * 3) % 4) * 0.03;
      const hx = getTerrainHeight(p.x + 0.4, p.z) - getTerrainHeight(p.x - 0.4, p.z);
      const hz = getTerrainHeight(p.x, p.z + 0.4) - getTerrainHeight(p.x, p.z - 0.4);
      pts.push({
        x: p.x,
        z: p.z,
        rotY: -Math.atan2(tan.z, tan.x) + jitter,
        tiltX: Math.atan2(hz, 0.8) * 0.7,
        tiltZ: -Math.atan2(hx, 0.8) * 0.7,
        w: baseL,
        l: baseW,
      });
    }
    return pts;
  }, []);

  return (
    <group>
      {/* Main terrain with Poly Haven rocky_trail_02 PBR + macro anti-tiling + close-up micro grit */}
      <mesh geometry={topGeometry} receiveShadow material={terrainMat} />

      {/* Smooth terrain-hugging GLSL desert wind-sand drift veil */}
      <mesh geometry={topGeometry} material={windVeilMat} raycast={() => null} />

      {/* 16 sculpted 3D Moon / Mars impact craters hugging local terrain slopes */}
      {MOON_CRATERS.map((c, idx) => {
        const y = getTerrainHeight(c.x, c.z);
        const hx = getTerrainHeight(c.x + 0.8, c.z) - getTerrainHeight(c.x - 0.8, c.z);
        const hz = getTerrainHeight(c.x, c.z + 0.8) - getTerrainHeight(c.x, c.z - 0.8);
        const tiltZ = -Math.atan2(hx, 1.6);
        const tiltX = Math.atan2(hz, 1.6);
        return (
          <mesh
            key={`crater-${idx}`}
            position={[c.x, y - 0.08, c.z]}
            rotation={[tiltX, idx * 1.15, tiltZ]}
            scale={[c.r, c.d, c.r]}
            geometry={craterGeo}
            receiveShadow
          >
            <meshStandardMaterial
              vertexColors
              color="#ffdcc4"
              map={groundTex.map}
              normalMap={groundTex.normalMap}
              normalScale={ISLAND_NORMAL_120}
              roughnessMap={groundTex.roughnessMap}
              aoMap={groundTex.aoMap}
              aoMapIntensity={0.78}
              roughness={0.92}
              envMapIntensity={0.42}
            />
          </mesh>
        );
      })}

      {/* Tapered floating rocky underside reusing ground PBR maps */}
      <mesh geometry={bottomGeometry} receiveShadow>
        <meshStandardMaterial
          vertexColors
          map={groundTex.map}
          normalMap={groundTex.normalMap}
          normalScale={ISLAND_NORMAL_140}
          roughnessMap={groundTex.roughnessMap}
          aoMap={groundTex.aoMap}
          aoMapIntensity={0.8}
          roughness={0.94}
          metalness={0.02}
        />
      </mesh>

      {/* Real Poly Haven photogrammetry canyon mesas (single InstancedMesh) */}
      <Suspense fallback={null}>
        <PhotogrammetryMesas />
      </Suspense>

      {/* Dark-slate roadways with golden inlay channels, flared entries & Mars dust collars */}
      {trails.map((trail, idx) => (
        <group key={idx}>
          <mesh geometry={trail.dustSkirt} receiveShadow raycast={() => null}>
            <meshStandardMaterial
              vertexColors
              transparent
              depthWrite={false}
              map={groundTex.map}
              roughness={1}
              metalness={0}
              envMapIntensity={0.32}
              polygonOffset
              polygonOffsetFactor={-1}
              polygonOffsetUnits={-1}
            />
          </mesh>
          <mesh geometry={trail.deck} receiveShadow>
            <meshStandardMaterial
              vertexColors
              color="#535c6b"
              map={slateTex.map}
              normalMap={slateTex.normalMap}
              normalScale={ISLAND_NORMAL_070}
              roughnessMap={slateTex.roughnessMap}
              aoMap={slateTex.aoMap}
              aoMapIntensity={0.62}
              roughness={0.76}
              metalness={0.14}
              envMapIntensity={0.75}
            />
          </mesh>
          <mesh geometry={trail.curb} castShadow receiveShadow>
            <meshStandardMaterial
              color="#cfc0b3"
              map={stoneTex.map}
              normalMap={stoneTex.normalMap}
              normalScale={ISLAND_NORMAL_070}
              roughnessMap={stoneTex.roughnessMap}
              roughness={0.86}
              metalness={0.05}
            />
          </mesh>
          <mesh geometry={trail.goldGlow} raycast={() => null}>
            <meshBasicMaterial
              ref={(el) => {
                trailGlowMats.current[idx] = el;
              }}
              vertexColors
              transparent
              opacity={0.22}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
              side={THREE.DoubleSide}
            />
          </mesh>
          <mesh geometry={trail.goldStrip} raycast={() => null}>
            <meshStandardMaterial
              ref={(el) => {
                trailCoreMats.current[idx] = el;
              }}
              vertexColors
              color="#fff4c8"
              emissive="#ffd46b"
              emissiveIntensity={1.32}
              transparent
              depthWrite={false}
              roughness={0.28}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      ))}

      {/* Extended curved warm-slate stepping tiles connecting Compass Plaza right into Booka courtyard */}
      {steppingStones.map(({ x, z, rotY, tiltX, tiltZ, w, l }, idx) => (
        <RoundedBox
          key={idx}
          args={[w, 0.16, l]}
          radius={0.05}
          smoothness={3}
          position={[x, getTerrainHeight(x, z) + 0.06, z]}
          rotation={[tiltX, rotY, tiltZ]}
          receiveShadow
          castShadow
        >
          <meshStandardMaterial
            color="#8f8983"
            map={stoneTex.map}
            normalMap={stoneTex.normalMap}
            normalScale={ISLAND_NORMAL_055}
            roughnessMap={stoneTex.roughnessMap}
            roughness={0.8}
            metalness={0.08}
          />
        </RoundedBox>
      ))}

      {/* Real Poly Haven photogrammetry boulders, outcrops, Namaqualand stones & Wild Rooibos bushes */}
      <Suspense fallback={null}>
        <PhotogrammetryBouldersAndOutcrops />
        <PhotogrammetryTalusStones />
        <PhotogrammetryDesertBushes />
      </Suspense>
    </group>
  );
}
