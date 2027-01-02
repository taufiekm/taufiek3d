import { Suspense, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { getIslandRadiusAtAngle, getTerrainHeight, ISLAND_SCALE } from '../../utils/terrain';
import {
  getRockyTrailTextures,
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

// Single-draw-call scatter & canyon mesa helpers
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
              emissiveIntensity={1.28}
              roughness={0.32}
              side={THREE.DoubleSide}
            />
          </mesh>
          <mesh geometry={trail.curb} castShadow receiveShadow>
            <meshStandardMaterial
              color="#d4c4b8"
              map={stoneTex.map}
              normalMap={stoneTex.normalMap}
              normalScale={ISLAND_NORMAL_070}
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
          receiveShadow
        >
          <meshStandardMaterial
            color="#e6ddd2"
            map={stoneTex.map}
            normalMap={stoneTex.normalMap}
            normalScale={ISLAND_NORMAL_055}
            roughnessMap={stoneTex.roughnessMap}
            roughness={0.82}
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
