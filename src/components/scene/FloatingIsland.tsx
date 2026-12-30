import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { getIslandRadiusAtAngle, getTerrainHeight, ISLAND_SCALE } from '../../utils/terrain';
import {
  getRammedEarthRockTextures,
  getRammedEarthTextures,
  getStoneBrickTextures,
} from '../../utils/proceduralTextures';
import { ZONES } from '../../data/portfolioData';
import { isMobileDevice } from '../../utils/device';
import { ContactShadowDecal } from './GlowHalo';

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

// Create a sculpted golden glowing ribbon geometry that hugs the terrain height
function createTrailGeometry(points: [number, number][], width = 1.15, yOffset = 0.08): THREE.BufferGeometry {
  const curve3 = new THREE.CatmullRomCurve3(
    points.map(([x, z]) => new THREE.Vector3(x, getTerrainHeight(x, z) + yOffset, z))
  );
  const segs = 64;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const pt = curve3.getPoint(t);
    const tangent = curve3.getTangent(t).setY(0).normalize();
    const perp = new THREE.Vector3(-tangent.z, 0, tangent.x);

    const left = pt.clone().addScaledVector(perp, width * 0.5);
    const right = pt.clone().addScaledVector(perp, -width * 0.5);
    left.y = getTerrainHeight(left.x, left.z) + yOffset;
    right.y = getTerrainHeight(right.x, right.z) + yOffset;

    positions.push(left.x, left.y, left.z, right.x, right.y, right.z);
    uvs.push(0, t, 1, t);

    if (i < segs) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Create 3D sculpted stone trim curbs flanking both sides of a golden trail ribbon
function createTrailCurbGeometry(
  points: [number, number][],
  innerHalfWidth: number,
  curbWidth = 0.24,
  curbHeight = 0.11,
  yOffset = 0.08
): THREE.BufferGeometry {
  const curve3 = new THREE.CatmullRomCurve3(
    points.map(([x, z]) => new THREE.Vector3(x, getTerrainHeight(x, z) + yOffset, z))
  );
  const segs = 64;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const uCoords = [0, 0.3, 0.7, 1.0];

  for (const side of [1, -1] as const) {
    const base = positions.length / 3;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const pt = curve3.getPoint(t);
      const tangent = curve3.getTangent(t).setY(0).normalize();
      const perp = new THREE.Vector3(-tangent.z, 0, tangent.x);

      const endTaper = Math.min(1, t * 14, (1 - t) * 14);
      const h = curbHeight * endTaper;

      const offsets = [
        innerHalfWidth - 0.04,
        innerHalfWidth + 0.03,
        innerHalfWidth + curbWidth - 0.06,
        innerHalfWidth + curbWidth,
      ];
      const heights = [-0.06, h, h * 0.9, -0.08];

      for (let k = 0; k < 4; k++) {
        const vx = pt.x + perp.x * side * offsets[k];
        const vz = pt.z + perp.z * side * offsets[k];
        const vy = getTerrainHeight(vx, vz) + yOffset + heights[k];
        positions.push(vx, vy, vz);
        uvs.push(uCoords[k], t * 10);
      }
    }

    for (let i = 0; i < segs; i++) {
      for (let k = 0; k < 3; k++) {
        const a = base + i * 4 + k;
        const b = a + 1;
        const c = base + (i + 1) * 4 + k;
        const d = c + 1;
        if (side === 1) {
          indices.push(a, b, c, b, d, c);
        } else {
          indices.push(a, c, b, b, c, d);
        }
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Chiseled faceted sandstone boulder geometry with baked top-dust & umber underside vertex colors
let cachedBoulderGeo: THREE.BufferGeometry | null = null;
function getChiseledBoulderGeo(): THREE.BufferGeometry {
  if (cachedBoulderGeo) return cachedBoulderGeo;
  const geo = new THREE.IcosahedronGeometry(1, 2);
  const pos = geo.attributes.position;

  const planes: { n: THREE.Vector3; d: number }[] = [
    { n: new THREE.Vector3(0.18, 0.96, 0.2).normalize(), d: 0.58 },
    { n: new THREE.Vector3(-0.78, 0.56, 0.26).normalize(), d: 0.67 },
    { n: new THREE.Vector3(0.84, 0.35, -0.42).normalize(), d: 0.69 },
    { n: new THREE.Vector3(0.12, 0.28, 0.95).normalize(), d: 0.72 },
    { n: new THREE.Vector3(-0.45, 0.22, -0.86).normalize(), d: 0.68 },
    { n: new THREE.Vector3(0.58, -0.62, 0.52).normalize(), d: 0.68 },
    { n: new THREE.Vector3(-0.15, -0.96, -0.22).normalize(), d: 0.56 },
    { n: new THREE.Vector3(-0.55, 0.72, -0.42).normalize(), d: 0.69 },
  ];

  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.set(pos.getX(i), pos.getY(i), pos.getZ(i));
    for (const pl of planes) {
      const dot = v.dot(pl.n);
      if (dot > pl.d) {
        v.addScaledVector(pl.n, -(dot - pl.d) * 0.88);
      }
    }
    // Carved diagonal rock split seam for bold faceted silhouette
    const splitDist = Math.abs(v.x * 0.68 + v.z * 0.52 - v.y * 0.35 - 0.12);
    if (splitDist < 0.12) {
      const notch = (1 - splitDist / 0.12);
      v.multiplyScalar(1 - notch * notch * 0.14);
    }
    const chip =
      Math.sin(v.x * 5.6 + v.z * 3.9) * 0.032 +
      Math.cos(v.y * 6.8 - v.x * 4.4) * 0.024;
    v.multiplyScalar(1 + chip);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();

  const norm = geo.attributes.normal;
  const colors: number[] = [];
  const topDust = new THREE.Color('#ffffff');
  const midStone = new THREE.Color('#faf0e8');
  const botShadow = new THREE.Color('#c7a496');
  const tmp = new THREE.Color();

  for (let i = 0; i < norm.count; i++) {
    const ny = norm.getY(i);
    if (ny > 0.35) {
      tmp.copy(midStone).lerp(topDust, Math.min(1, (ny - 0.35) / 0.55) * 0.85);
    } else if (ny < -0.2) {
      tmp.copy(midStone).lerp(botShadow, Math.min(1, (-0.2 - ny) / 0.7) * 0.82);
    } else {
      tmp.copy(midStone);
    }
    colors.push(tmp.r, tmp.g, tmp.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  cachedBoulderGeo = geo;
  return cachedBoulderGeo;
}

// Stratified angular canyon mesa geometry with deep stepped ledges, erosion clefts & crevice AO colors
let cachedMesaGeo: THREE.BufferGeometry | null = null;
function getStratifiedMesaGeo(): THREE.BufferGeometry {
  if (cachedMesaGeo) return cachedMesaGeo;
  const geo = new THREE.DodecahedronGeometry(1, 3);
  const pos = geo.attributes.position;
  const indentAmounts = new Float32Array(pos.count);
  const cleftAngles = [0.65, 2.75, -1.65];

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ang = Math.atan2(z, x);

    // Deeper stepped horizontal sedimentary canyon shelves
    const shelf = Math.sin(y * 8.5) * 0.085 + Math.sin(y * 17.5 + 0.6) * 0.028;
    const facet = Math.cos(ang * 5.0 + 0.4) * 0.062 + Math.sin(ang * 3.0 - 0.9) * 0.044;

    // 3 vertical erosion clefts / gullies carved into cliff face
    let cleft = 0;
    for (const ca of cleftAngles) {
      const diff = Math.abs(Math.atan2(Math.sin(ang - ca), Math.cos(ang - ca)));
      if (diff < 0.28) {
        const g = 1 - diff / 0.28;
        cleft = Math.max(cleft, g * g * (0.65 + 0.35 * Math.cos(y * 3.2)));
      }
    }

    const flatY = y > 0.60 ? 0.60 + (y - 0.60) * 0.26 : y < -0.64 ? -0.64 + (y + 0.64) * 0.34 : y;
    const radialScale = 1 + shelf + facet - cleft * 0.16;
    pos.setXYZ(i, x * radialScale, flatY, z * radialScale);
    indentAmounts[i] = Math.max(0, -shelf / 0.11) * 0.55 + cleft * 0.65;
  }
  geo.computeVertexNormals();

  const norm = geo.attributes.normal;
  const colors: number[] = [];
  const ledgeDust = new THREE.Color('#ffffff');
  const cliffRust = new THREE.Color('#faf0e8');
  const undercut = new THREE.Color('#b08b7d');
  const tmp = new THREE.Color();

  for (let i = 0; i < norm.count; i++) {
    const ny = norm.getY(i);
    if (ny > 0.38) {
      tmp.copy(cliffRust).lerp(ledgeDust, Math.min(1, (ny - 0.38) / 0.52) * 0.9);
    } else if (ny < -0.15) {
      tmp.copy(cliffRust).lerp(undercut, Math.min(1, (-0.15 - ny) / 0.62) * 0.85);
    } else {
      tmp.copy(cliffRust);
    }
    const creaseAO = Math.min(0.85, indentAmounts[i]);
    if (creaseAO > 0.02) {
      tmp.lerp(undercut, creaseAO * 0.68);
    }
    colors.push(tmp.r, tmp.g, tmp.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  cachedMesaGeo = geo;
  return cachedMesaGeo;
}

// Flattened chiseled sandstone slab geometry for half-buried cracked rock outcrops
let cachedRockSlabGeo: THREE.BufferGeometry | null = null;
function getRockSlabGeo(): THREE.BufferGeometry {
  if (cachedRockSlabGeo) return cachedRockSlabGeo;
  const geo = new THREE.IcosahedronGeometry(1, 2);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  const planes: { n: THREE.Vector3; d: number }[] = [
    { n: new THREE.Vector3(0.05, 0.99, 0.04).normalize(), d: 0.24 },
    { n: new THREE.Vector3(-0.04, -0.99, -0.05).normalize(), d: 0.26 },
    { n: new THREE.Vector3(0.86, 0.34, 0.38).normalize(), d: 0.72 },
    { n: new THREE.Vector3(-0.78, 0.26, 0.56).normalize(), d: 0.7 },
    { n: new THREE.Vector3(0.22, 0.2, -0.95).normalize(), d: 0.74 },
  ];
  for (let i = 0; i < pos.count; i++) {
    v.set(pos.getX(i), pos.getY(i), pos.getZ(i));
    v.y *= 0.42;
    for (const pl of planes) {
      const dot = v.dot(pl.n);
      if (dot > pl.d) v.addScaledVector(pl.n, -(dot - pl.d) * 0.9);
    }
    const chip = Math.sin(v.x * 6.4 + v.z * 5.2) * 0.04 + Math.cos(v.z * 7.8 - v.x * 4.3) * 0.03;
    v.x *= 1 + chip;
    v.z *= 1 + chip;
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  const norm = geo.attributes.normal;
  const colors: number[] = [];
  const topCol = new THREE.Color('#fff4ea');
  const sideCol = new THREE.Color('#ebd5c4');
  const botCol = new THREE.Color('#b69284');
  const tmp = new THREE.Color();
  for (let i = 0; i < norm.count; i++) {
    const ny = norm.getY(i);
    if (ny > 0.35) tmp.copy(sideCol).lerp(topCol, Math.min(1, (ny - 0.35) / 0.55));
    else if (ny < -0.1) tmp.copy(sideCol).lerp(botCol, Math.min(1, (-0.1 - ny) / 0.65));
    else tmp.copy(sideCol);
    colors.push(tmp.r, tmp.g, tmp.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  cachedRockSlabGeo = geo;
  return cachedRockSlabGeo;
}

function LayeredMesa({ pos, scale, layers = 4, seed, lavenderBase }: RockClusterSpec) {
  const isMobile = useMemo(() => isMobileDevice(), []);
  const groundY = getTerrainHeight(pos[0], pos[2]);
  const hx = getTerrainHeight(pos[0] + 0.9, pos[2]) - getTerrainHeight(pos[0] - 0.9, pos[2]);
  const hz = getTerrainHeight(pos[0], pos[2] + 0.9) - getTerrainHeight(pos[0], pos[2] - 0.9);
  const tiltZ = -Math.atan2(hx, 1.8);
  const tiltX = Math.atan2(hz, 1.8);
  const tierColors = ['#ffd4bd', '#ffe0cc', '#ffe9d6', '#fccbb2', '#f7c1a8'];
  const mesaGeo = useMemo(() => getStratifiedMesaGeo(), []);
  const rockTex = useMemo(() => getRammedEarthRockTextures(), []);
  const groundTex = useMemo(() => getRammedEarthTextures(), []);

  const tiers = useMemo(() => {
    const arr = [];
    for (let i = 0; i < layers; i++) {
      const ratio = 1 - i * 0.19;
      const ox = Math.sin(seed * 3.1 + i * 1.9) * 0.25 * scale;
      const oz = Math.cos(seed * 2.4 + i * 2.3) * 0.25 * scale;
      arr.push({
        y: i * 0.72 * scale + 0.28 * scale,
        rx: (1.55 * ratio + (i === 0 ? 0.25 : 0)) * scale,
        ry: 0.56 * scale,
        rz: (1.35 * ratio + Math.sin(seed + i) * 0.12) * scale,
        ox,
        oz,
        rotY: seed * 0.7 + i * 0.9,
        color: tierColors[(i + seed) % tierColors.length],
      });
    }
    return arr;
  }, [layers, scale, seed]);

  return (
    <group position={[pos[0], groundY - 0.15, pos[2]]}>
      <ContactShadowDecal
        position={[0, 0.18, 0]}
        rotation={[tiltX, 0, tiltZ]}
        radiusX={2.05 * scale}
        radiusZ={1.85 * scale}
        opacity={0.3}
      />
      {lavenderBase && (
        <mesh
          position={[0, 0.16 * scale, 0]}
          scale={[2.35 * scale, 0.42 * scale, 2.05 * scale]}
          geometry={mesaGeo}
          receiveShadow
        >
          <meshStandardMaterial
            color="#faeee5"
            map={groundTex.map}
            normalMap={groundTex.normalMap}
            normalScale={new THREE.Vector2(0.6, 0.6)}
            roughnessMap={groundTex.roughnessMap}
            aoMap={groundTex.aoMap}
            aoMapIntensity={0.45}
            roughness={0.92}
            metalness={0}
          />
        </mesh>
      )}
      {tiers.map((tier, idx) => (
        <mesh
          key={idx}
          position={[tier.ox, tier.y, tier.oz]}
          rotation={[0, tier.rotY, 0]}
          scale={[tier.rx, tier.ry, tier.rz]}
          geometry={mesaGeo}
          castShadow
          receiveShadow
        >
          {isMobile ? (
            <meshStandardMaterial
              vertexColors
              color={tier.color}
              map={rockTex.map}
              normalMap={rockTex.normalMap}
              normalScale={new THREE.Vector2(1.55, 1.55)}
              roughnessMap={rockTex.roughnessMap}
              aoMap={rockTex.aoMap}
              aoMapIntensity={0.88}
              roughness={0.9}
              metalness={0.02}
              envMapIntensity={0.68}
            />
          ) : (
            <meshPhysicalMaterial
              vertexColors
              color={tier.color}
              map={rockTex.map}
              normalMap={rockTex.normalMap}
              normalScale={new THREE.Vector2(1.55, 1.55)}
              roughnessMap={rockTex.roughnessMap}
              aoMap={rockTex.aoMap}
              aoMapIntensity={0.88}
              roughness={0.9}
              metalness={0.02}
              sheen={0.16}
              sheenRoughness={0.88}
              sheenColor="#f5cfa8"
              envMapIntensity={0.68}
            />
          )}
        </mesh>
      ))}
    </group>
  );
}

// Single-draw-call scatter of Martian talus pebbles clustered around mesa bases & open sand
const TRAIL_EXCLUSION_SEGMENTS: [[number, number], [number, number]][] = [
  [[0, 21.6], [0, 13.23]],
  [[-4.04, 9.46], [-9.2, 10.65]],
  [[-9.2, 10.65], [-15.2, 11.75]],
  [[-15.2, 11.75], [-19.45, 11.25]],
  [[-2.32, 5.86], [-6.8, 0.8]],
  [[-6.8, 0.8], [-12.0, -4.6]],
  [[-12.0, -4.6], [-17.97, -10.63]],
  [[2.32, 5.86], [5.8, 2.2]],
  [[5.8, 2.2], [6.4, -1.6]],
  [[6.4, -1.6], [4.1, -4.2]],
  [[4.1, -4.2], [1.0, -5.85]],
  [[1.08, -17.23], [6.42, -22.62]],
  [[4.95, 9.28], [19.65, 8.65]],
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

function TalusPebbleScatter() {
  const meshRef = useRef<THREE.InstancedMesh | null>(null);
  const boulderGeo = useMemo(() => getChiseledBoulderGeo(), []);
  const rockTex = useMemo(() => getRammedEarthRockTextures(), []);
  const count = useMemo(() => (isMobileDevice() ? 85 : 165), []);

  const items = useMemo(() => {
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

    const list: { x: number; y: number; z: number; sx: number; sy: number; sz: number; rx: number; ry: number; rz: number; ci: number }[] = [];
    const mesaTarget = Math.floor(count * 0.65);

    let attempts = 0;
    while (list.length < count && attempts < count * 18) {
      attempts++;
      let x = 0;
      let z = 0;
      if (list.length < mesaTarget) {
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
      const base = 0.14 + Math.pow(rand(), 1.8) * 0.34;
      list.push({
        x,
        y: getTerrainHeight(x, z) + base * 0.24,
        z,
        sx: base * (0.85 + rand() * 0.55),
        sy: base * (0.48 + rand() * 0.35),
        sz: base * (0.85 + rand() * 0.55),
        rx: (rand() - 0.5) * 0.45,
        ry: rand() * Math.PI * 2,
        rz: (rand() - 0.5) * 0.45,
        ci: Math.floor(rand() * 4),
      });
    }
    return list;
  }, [count]);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const palette = [
      new THREE.Color('#dcd2cc'),
      new THREE.Color('#ebc0aa'),
      new THREE.Color('#f5d2be'),
      new THREE.Color('#fce2ce'),
    ];
    for (let i = 0; i < count; i++) {
      const it = items[i];
      if (!it) {
        dummy.position.set(0, -100, 0);
        dummy.scale.setScalar(0);
      } else {
        dummy.position.set(it.x, it.y, it.z);
        dummy.rotation.set(it.rx, it.ry, it.rz);
        dummy.scale.set(it.sx, it.sy, it.sz);
        mesh.setColorAt(i, palette[it.ci]);
      }
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [count, items]);

  return (
    <instancedMesh
      ref={meshRef}
      args={[boulderGeo, undefined, count]}
      castShadow
      receiveShadow
    >
      <meshStandardMaterial
        vertexColors
        map={rockTex.map}
        normalMap={rockTex.normalMap}
        normalScale={new THREE.Vector2(1.3, 1.3)}
        roughnessMap={rockTex.roughnessMap}
        aoMap={rockTex.aoMap}
        aoMapIntensity={0.78}
        roughness={0.92}
      />
    </instancedMesh>
  );
}

// Half-buried flat sedimentary cracked rock slab outcrops breaking up open ground planes
function CrackedGroundOutcrops() {
  const meshRef = useRef<THREE.InstancedMesh | null>(null);
  const slabGeo = useMemo(() => getRockSlabGeo(), []);
  const rockTex = useMemo(() => getRammedEarthRockTextures(), []);
  const count = useMemo(() => (isMobileDevice() ? 20 : 36), []);

  const items = useMemo(() => {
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

    const list: { x: number; y: number; z: number; sx: number; sy: number; sz: number; rx: number; ry: number; rz: number; ci: number }[] = [];
    let attempts = 0;
    while (list.length < count && attempts < count * 28) {
      attempts++;
      const a = rand() * Math.PI * 2;
      const r = Math.sqrt(rand()) * (getIslandRadiusAtAngle(a) - 4.0 * ISLAND_SCALE);
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const base = 0.85 + rand() * 0.95;
      if (!isClear(x, z, base * 1.15)) continue;
      const hx = getTerrainHeight(x + 0.8, z) - getTerrainHeight(x - 0.8, z);
      const hz = getTerrainHeight(x, z + 0.8) - getTerrainHeight(x, z - 0.8);
      const tiltZ = -Math.atan2(hx, 1.6);
      const tiltX = Math.atan2(hz, 1.6);
      list.push({
        x,
        y: getTerrainHeight(x, z) + 0.03 + rand() * 0.05,
        z,
        sx: base * (0.95 + rand() * 0.65),
        sy: 0.42 + rand() * 0.36,
        sz: base * (0.78 + rand() * 0.55),
        rx: tiltX + (rand() - 0.5) * 0.06,
        ry: rand() * Math.PI * 2,
        rz: tiltZ + (rand() - 0.5) * 0.06,
        ci: Math.floor(rand() * 4),
      });
    }
    return list;
  }, [count]);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const palette = [
      new THREE.Color('#eed8ca'),
      new THREE.Color('#f7dfcc'),
      new THREE.Color('#e6cfc2'),
      new THREE.Color('#f2cfb8'),
    ];
    for (let i = 0; i < count; i++) {
      const it = items[i];
      if (!it) {
        dummy.position.set(0, -100, 0);
        dummy.scale.setScalar(0);
      } else {
        dummy.position.set(it.x, it.y, it.z);
        dummy.rotation.set(it.rx, it.ry, it.rz);
        dummy.scale.set(it.sx, it.sy, it.sz);
        mesh.setColorAt(i, palette[it.ci]);
      }
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [count, items]);

  return (
    <instancedMesh
      ref={meshRef}
      args={[slabGeo, undefined, count]}
      castShadow
      receiveShadow
    >
      <meshStandardMaterial
        vertexColors
        map={rockTex.map}
        normalMap={rockTex.normalMap}
        normalScale={new THREE.Vector2(1.3, 1.3)}
        roughnessMap={rockTex.roughnessMap}
        aoMap={rockTex.aoMap}
        aoMapIntensity={0.78}
        roughness={0.92}
      />
    </instancedMesh>
  );
}

const WIND_VEIL_VERT = /* glsl */ `
  varying vec3 vPos;
  void main() {
    vPos = position;
    vec3 displaced = position + vec3(0.0, 0.055, 0.0);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
  }
`;

const WIND_VEIL_FRAG = /* glsl */ `
  uniform float uTime;
  varying vec3 vPos;

  float hash21(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.23);
    return fract(p.x * p.y);
  }

  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
      mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.55;
    for (int i = 0; i < 3; i++) {
      v += a * vnoise(p);
      p = p * 2.03 + vec2(17.1, 31.7);
      a *= 0.45;
    }
    return v;
  }

  void main() {
    vec2 windDir = normalize(vec2(0.92, 0.36));
    vec2 windPerp = vec2(-windDir.y, windDir.x);

    float along = dot(vPos.xz, windDir);
    float across = dot(vPos.xz, windPerp);

    // Subtle sinusoidal cross-wind meander so streams feel organic, never tiled stripes
    float meander = sin(along * 0.085 - uTime * 0.24) * 1.15;
    vec2 broadUV = vec2(along * 0.055 - uTime * 0.28, (across + meander) * 0.20);
    float warp = fbm(broadUV * 0.7 + vec2(-uTime * 0.09, 2.3));
    float broad = smoothstep(0.46, 0.84, fbm(broadUV + vec2(warp * 0.85, warp * 0.45)));

    vec2 fineUV = vec2(along * 0.10 - uTime * 0.52, (across + meander * 0.65) * 0.36 + 7.4);
    float fine = smoothstep(0.50, 0.88, fbm(fineUV + vec2(warp * 0.5, -warp * 0.3)));

    // Fade smoothly at steep island cliff rim and soften over Landing Pad & Compass Plaza
    float edgeMask = smoothstep(-0.8, 0.25, vPos.y);
    float padMask = smoothstep(3.8, 6.2, length(vPos.xz - vec2(0.0, 25.9)));
    float plazaMask = smoothstep(3.2, 5.4, length(vPos.xz - vec2(0.0, 9.18)));
    float mask = edgeMask * mix(0.25, 1.0, padMask) * mix(0.32, 1.0, plazaMask);

    vec3 col = mix(vec3(0.95, 0.76, 0.60), vec3(1.0, 0.91, 0.81), fine);
    float alpha = clamp((broad * 0.22 + fine * 0.14) * mask, 0.0, 0.30);
    if (alpha < 0.004) discard;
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
  const innerDark = new THREE.Color('#b58c7e');
  const sunlitLip = new THREE.Color('#fff6ee');
  const outerBlend = new THREE.Color('#faeee5');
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
  const groundTex = useMemo(() => getRammedEarthTextures(), []);
  const rockTex = useMemo(() => getRammedEarthRockTextures(), []);
  const stoneTex = useMemo(() => getStoneBrickTextures(), []);
  const boulderGeo = useMemo(() => getChiseledBoulderGeo(), []);
  const craterGeo = useMemo(() => getMoonCraterGeo(), []);
  const trailCoreMats = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  const trailGlowMats = useRef<(THREE.MeshBasicMaterial | null)[]>([]);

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
      if (m) m.emissiveIntensity = 1.45 + Math.sin(t * 2.2 + i * 0.9) * 0.35;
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

    const peachColor = new THREE.Color('#fff6ee');
    const warmSand = new THREE.Color('#f7e6d8');
    const ridgeCoral = new THREE.Color('#edd2c0');
    const edgeDust = new THREE.Color('#d8bfb4');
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

  // Luminous golden energy paths matching the scaled overworld map
  const trails = useMemo(
    () => {
      const specs: {
        pts: [number, number][];
        coreWidth: number;
        coreY: number;
        edgeWidth: number;
        edgeY: number;
      }[] = [
        // T0: Arrival -> Compass Plaza (tucked cleanly under both rims)
        {
          pts: [
            [0, 21.6],
            [0, 17.5],
            [0, 13.23],
          ],
          coreWidth: 1.35,
          coreY: 0.08,
          edgeWidth: 1.95,
          edgeY: 0.05,
        },
        // T1: Compass Plaza -> Orbi Trade front dock (sweeping south of TechPod #2 & coin pedestal)
        {
          pts: [
            [-4.04, 9.46],
            [-9.2, 10.65],
            [-15.2, 11.75],
            [-19.45, 11.25],
          ],
          coreWidth: 1.28,
          coreY: 0.08,
          edgeWidth: 1.85,
          edgeY: 0.05,
        },
        // T2: Compass Plaza NW -> 14daypilot Airfield apron front-right edge (clear of lamp & airplane)
        {
          pts: [
            [-2.32, 5.86],
            [-6.8, 0.8],
            [-12.0, -4.6],
            [-15.8, -8.2],
            [-17.97, -10.63],
          ],
          coreWidth: 1.25,
          coreY: 0.1,
          edgeWidth: 1.8,
          edgeY: 0.06,
        },
        // T3: Compass Plaza NE -> Observatory open South balustrade entrance
        {
          pts: [
            [2.32, 5.86],
            [5.8, 2.2],
            [6.4, -1.6],
            [4.1, -4.2],
            [1.0, -5.85],
          ],
          coreWidth: 1.2,
          coreY: 0.1,
          edgeWidth: 1.75,
          edgeY: 0.06,
        },
        // T4: Observatory open North balustrade exit -> Designer Studio front wooden stairs foot
        {
          pts: [
            [1.08, -17.23],
            [2.35, -19.25],
            [4.35, -21.15],
            [6.42, -22.62],
          ],
          coreWidth: 1.15,
          coreY: 0.11,
          edgeWidth: 1.68,
          edgeY: 0.07,
        },
      ];

      return specs.map(({ pts, coreWidth, coreY, edgeWidth, edgeY }) => ({
        core: createTrailGeometry(pts, coreWidth, coreY),
        edge: createTrailGeometry(pts, edgeWidth, edgeY),
        curb: createTrailCurbGeometry(pts, coreWidth * 0.5 + 0.03, 0.24, 0.11, coreY),
      }));
    },
    []
  );

  // Curved cream stepping stones spanning cleanly from Compass Plaza East rim to Booka entrance
  const steppingStones = useMemo(() => {
    const count = 13;
    const pts: { x: number; z: number; rotY: number }[] = [];
    const sample = (t: number): [number, number] => [
      4.95 + t * 14.7,
      9.28 - t * 0.63 + Math.sin(t * Math.PI) * 0.35,
    ];
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const [sx, sz] = sample(t);
      const [nx, nz] = sample(Math.min(1, t + 0.02));
      const [px, pz] = sample(Math.max(0, t - 0.02));
      const rotY = -Math.atan2(nz - pz, nx - px);
      pts.push({ x: sx, z: sz, rotY });
    }
    return pts;
  }, []);

  return (
    <group>
      {/* Main terrain with Poliigon Rammed Earth PBR maps & baked cracks */}
      <mesh geometry={topGeometry} receiveShadow castShadow>
        <meshStandardMaterial
          vertexColors
          map={groundTex.map}
          normalMap={groundTex.normalMap}
          normalScale={new THREE.Vector2(1.45, 1.45)}
          roughnessMap={groundTex.roughnessMap}
          aoMap={groundTex.aoMap}
          aoMapIntensity={0.85}
          roughness={0.9}
          metalness={0.02}
          envMapIntensity={0.62}
        />
      </mesh>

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
              map={groundTex.map}
              normalMap={groundTex.normalMap}
              normalScale={new THREE.Vector2(1.2, 1.2)}
              roughnessMap={groundTex.roughnessMap}
              aoMap={groundTex.aoMap}
              aoMapIntensity={0.8}
              roughness={0.92}
            />
          </mesh>
        );
      })}

      {/* Tapered floating rocky underside with stratified rock normal relief */}
      <mesh geometry={bottomGeometry} receiveShadow>
        <meshStandardMaterial
          vertexColors
          map={rockTex.map}
          normalMap={rockTex.normalMap}
          normalScale={new THREE.Vector2(1.4, 1.4)}
          roughnessMap={rockTex.roughnessMap}
          aoMap={rockTex.aoMap}
          aoMapIntensity={0.8}
          roughness={0.94}
          metalness={0.02}
        />
      </mesh>

      {/* Layered coral-terracotta rock ridges & lavender shadow mounds */}
      {ROCK_CLUSTERS.map((cluster, idx) => (
        <LayeredMesa key={idx} {...cluster} />
      ))}

      {/* Glowing golden energy trails with animated shimmer & additive halo strip */}
      {trails.map((trail, idx) => (
        <group key={idx}>
          <mesh geometry={trail.edge} raycast={() => null}>
            <meshBasicMaterial
              ref={(el) => {
                trailGlowMats.current[idx] = el;
              }}
              color="#ffcf66"
              transparent
              opacity={0.28}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
              side={THREE.DoubleSide}
            />
          </mesh>
          <mesh geometry={trail.core}>
            <meshStandardMaterial
              ref={(el) => {
                trailCoreMats.current[idx] = el;
              }}
              color="#fff4c8"
              emissive="#ffd675"
              emissiveIntensity={1.55}
              roughness={0.32}
              side={THREE.DoubleSide}
            />
          </mesh>
          <mesh geometry={trail.curb} castShadow receiveShadow>
            <meshStandardMaterial
              color="#d4c4b8"
              map={stoneTex.map}
              normalMap={stoneTex.normalMap}
              normalScale={new THREE.Vector2(0.7, 0.7)}
              roughnessMap={stoneTex.roughnessMap}
              roughness={0.84}
              metalness={0.06}
            />
          </mesh>
        </group>
      ))}

      {/* Neat curved hand-carved stone stepping tiles connecting Compass Plaza to Booka */}
      {steppingStones.map(({ x, z, rotY }, idx) => (
        <RoundedBox
          key={idx}
          args={[0.72, 0.16, 1.15]}
          radius={0.055}
          smoothness={3}
          position={[x, getTerrainHeight(x, z) + 0.08, z]}
          rotation={[0, rotY, 0]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial
            color="#e6ddd2"
            map={stoneTex.map}
            normalMap={stoneTex.normalMap}
            normalScale={new THREE.Vector2(0.55, 0.55)}
            roughnessMap={stoneTex.roughnessMap}
            roughness={0.82}
          />
        </RoundedBox>
      ))}

      {/* Scattered chiseled sandstone boulders with baked top-dust shading */}
      {PEBBLES.map((p, idx) => (
        <mesh
          key={idx}
          position={[p.x, getTerrainHeight(p.x, p.z) + p.s * 0.28, p.z]}
          rotation={[idx * 0.3, idx * 1.1, idx * 0.2]}
          scale={[p.s * 1.2, p.s * 0.78, p.s]}
          geometry={boulderGeo}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial
            vertexColors
            color={p.c}
            map={rockTex.map}
            normalMap={rockTex.normalMap}
            normalScale={new THREE.Vector2(1.3, 1.3)}
            roughnessMap={rockTex.roughnessMap}
            aoMap={rockTex.aoMap}
            aoMapIntensity={0.78}
            roughness={0.92}
          />
        </mesh>
      ))}

      {/* Single-draw-call Martian talus pebble scatter & half-buried cracked rock slab outcrops */}
      <TalusPebbleScatter />
      <CrackedGroundOutcrops />

      {/* Stylized miniature desert grass tufts along trails and rock edges */}
      {[
        [-5.2, 20.4], [5.4, 21.0], [-7.4, 13.8], [7.2, 13.5], [-13.5, 11.4],
        [13.4, 11.2], [-18.2, 5.2], [17.2, 2.0], [-10.8, 1.4], [10.4, -0.8],
        [-14.8, -5.2], [14.2, -7.8], [-6.8, -11.4], [8.8, -12.8], [-3.8, -17.5],
        [12.2, -16.8], [-22.4, -6.5], [22.2, 4.2],
      ].map(([gx, gz], idx) => {
        const x = gx * ISLAND_SCALE;
        const z = gz * ISLAND_SCALE;
        const gy = getTerrainHeight(x, z);
        const bladeColor = idx % 3 === 0 ? '#78a882' : idx % 3 === 1 ? '#9ba86e' : '#c8876d';
        return (
          <group key={`tuft-${idx}`} position={[x, gy, z]} rotation={[0, idx * 0.9, 0]}>
            {[0, 1, 2].map((b) => (
              <mesh
                key={b}
                position={[Math.cos(b * 2.1) * 0.14, 0.24, Math.sin(b * 2.1) * 0.14]}
                rotation={[0.28 * Math.sin(b * 2.1), b * 2.1, 0.28 * Math.cos(b * 2.1)]}
                castShadow
              >
                <coneGeometry args={[0.075, 0.56 + (b === 0 ? 0.14 : 0), 5]} />
                <meshStandardMaterial color={bladeColor} roughness={0.85} />
              </mesh>
            ))}
          </group>
        );
      })}
    </group>
  );
}
