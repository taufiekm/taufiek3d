import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { getIslandRadiusAtAngle, getTerrainHeight, ISLAND_SCALE } from '../../utils/terrain';
import {
  getLavenderTextures,
  getRockTextures,
  getSandTextures,
  getStoneBrickTextures,
} from '../../utils/proceduralTextures';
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
  { x: -4.2 * ISLAND_SCALE, z: 19.2 * ISLAND_SCALE, s: 0.5, c: '#c8a596' },
  { x: -5.6 * ISLAND_SCALE, z: 17.4 * ISLAND_SCALE, s: 0.34, c: '#b89bb8' },
  { x: 4.5 * ISLAND_SCALE, z: 18.8 * ISLAND_SCALE, s: 0.54, c: '#c7a495' },
  { x: 6.1 * ISLAND_SCALE, z: 16.2 * ISLAND_SCALE, s: 0.36, c: '#d89b84' },
  { x: -7.8 * ISLAND_SCALE, z: 10.6 * ISLAND_SCALE, s: 0.44, c: '#c9a394' },
  { x: 7.4 * ISLAND_SCALE, z: 11.4 * ISLAND_SCALE, s: 0.48, c: '#b494cb' },
  { x: -8.6 * ISLAND_SCALE, z: 4.2 * ISLAND_SCALE, s: 0.42, c: '#c69e90' },
  { x: 8.8 * ISLAND_SCALE, z: 0.8 * ISLAND_SCALE, s: 0.38, c: '#d48d75' },
  { x: -4.8 * ISLAND_SCALE, z: 13.8 * ISLAND_SCALE, s: 0.32, c: '#a486ce' },
  { x: 4.1 * ISLAND_SCALE, z: 12.6 * ISLAND_SCALE, s: 0.3, c: '#c7a596' },
  { x: -11.4 * ISLAND_SCALE, z: 9.8 * ISLAND_SCALE, s: 0.46, c: '#b595c9' },
  { x: 11.2 * ISLAND_SCALE, z: 9.5 * ISLAND_SCALE, s: 0.52, c: '#cf9680' },
  { x: -19.2 * ISLAND_SCALE, z: 10.2 * ISLAND_SCALE, s: 0.48, c: '#d48f78' },
  { x: 19.4 * ISLAND_SCALE, z: 8.2 * ISLAND_SCALE, s: 0.42, c: '#b897c8' },
  { x: -16.8 * ISLAND_SCALE, z: -4.2 * ISLAND_SCALE, s: 0.46, c: '#a88cd0' },
  { x: 12.6 * ISLAND_SCALE, z: -5.4 * ISLAND_SCALE, s: 0.48, c: '#b894cf' },
  { x: -5.8 * ISLAND_SCALE, z: -13.6 * ISLAND_SCALE, s: 0.4, c: '#c8a394' },
  { x: 8.2 * ISLAND_SCALE, z: -14.2 * ISLAND_SCALE, s: 0.36, c: '#a789cc' },
  { x: -2.4 * ISLAND_SCALE, z: 1.5 * ISLAND_SCALE, s: 0.32, c: '#c8a394' },
  { x: 1.1 * ISLAND_SCALE, z: 1.6 * ISLAND_SCALE, s: 0.35, c: '#b292c8' },
  { x: -7.5 * ISLAND_SCALE, z: 15.2 * ISLAND_SCALE, s: 0.38, c: '#d48f78' },
  { x: 8.2 * ISLAND_SCALE, z: 15.8 * ISLAND_SCALE, s: 0.42, c: '#b292c8' },
  { x: -14.5 * ISLAND_SCALE, z: -0.5 * ISLAND_SCALE, s: 0.36, c: '#c8a394' },
  { x: 14.8 * ISLAND_SCALE, z: -1.8 * ISLAND_SCALE, s: 0.4, c: '#a789cc' },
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

// Shared stratified rounded clay rock geometry so boulders have sculpted organic ridges
function createSculptedRockGeometry(): THREE.BufferGeometry {
  const geo = new THREE.DodecahedronGeometry(1, 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ridge = Math.sin(y * 6.5) * 0.055;
    const lump = Math.sin(x * 3.1 + z * 2.4) * 0.075 + Math.cos(z * 3.8 - x * 2.2) * 0.05;
    // Slightly flatten top and bottom for cute stacked sandstone strata
    const flatY = y > 0.68 ? 0.68 + (y - 0.68) * 0.45 : y < -0.68 ? -0.68 + (y + 0.68) * 0.55 : y;
    const radialScale = 1 + ridge + lump;
    pos.setXYZ(i, x * radialScale, flatY, z * radialScale);
  }
  geo.computeVertexNormals();
  return geo;
}

let cachedRockGeo: THREE.BufferGeometry | null = null;
function getSculptedRockGeo(): THREE.BufferGeometry {
  if (!cachedRockGeo) cachedRockGeo = createSculptedRockGeometry();
  return cachedRockGeo;
}

function LayeredMesa({ pos, scale, layers = 4, seed, lavenderBase }: RockClusterSpec) {
  const isMobile = useMemo(() => isMobileDevice(), []);
  const groundY = getTerrainHeight(pos[0], pos[2]);
  const hx = getTerrainHeight(pos[0] + 0.9, pos[2]) - getTerrainHeight(pos[0] - 0.9, pos[2]);
  const hz = getTerrainHeight(pos[0], pos[2] + 0.9) - getTerrainHeight(pos[0], pos[2] - 0.9);
  const tiltZ = -Math.atan2(hx, 1.8);
  const tiltX = Math.atan2(hz, 1.8);
  const tierColors = ['#d8765e', '#df8269', '#e69074', '#ec9c7f', '#e1896e'];
  const rockGeo = useMemo(() => getSculptedRockGeo(), []);
  const rockTex = useMemo(() => getRockTextures(), []);
  const lavTex = useMemo(() => getLavenderTextures(), []);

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
          position={[0, 0.22 * scale, 0]}
          scale={[2.25 * scale, 0.55 * scale, 1.95 * scale]}
          geometry={rockGeo}
          receiveShadow
        >
          <meshStandardMaterial
            color="#a688cb"
            map={lavTex.map}
            normalMap={lavTex.normalMap}
            normalScale={new THREE.Vector2(0.55, 0.55)}
            roughnessMap={lavTex.roughnessMap}
            roughness={0.94}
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
          geometry={rockGeo}
          castShadow
          receiveShadow
        >
          {isMobile ? (
            <meshStandardMaterial
              color={tier.color}
              map={rockTex.map}
              normalMap={rockTex.normalMap}
              normalScale={new THREE.Vector2(1.15, 1.15)}
              roughnessMap={rockTex.roughnessMap}
              roughness={0.84}
              metalness={0.02}
              envMapIntensity={0.72}
            />
          ) : (
            <meshPhysicalMaterial
              color={tier.color}
              map={rockTex.map}
              normalMap={rockTex.normalMap}
              normalScale={new THREE.Vector2(1.15, 1.15)}
              roughnessMap={rockTex.roughnessMap}
              roughness={0.84}
              metalness={0.02}
              sheen={0.28}
              sheenRoughness={0.82}
              sheenColor="#ffd8c4"
              envMapIntensity={0.72}
            />
          )}
        </mesh>
      ))}
    </group>
  );
}

// 16 sculpted 3D Moon / Mars impact craters placed in verified-clear open space across the island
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
  { x: -24.2, z: -5.8, r: 1.4, d: 0.9 },
  { x: -7.4, z: -7.2, r: 1.6, d: 1.0 },
  { x: 13.2, z: -3.5, r: 2.05, d: 1.15 },
  { x: 17.8, z: -6.2, r: 1.3, d: 0.85 },
  { x: 11.6, z: -13.2, r: 1.55, d: 0.95 },
  { x: -8.8, z: -19.8, r: 1.7, d: 1.05 },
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
    new THREE.Vector2(1.38, -0.08),
  ];
  const geo = new THREE.LatheGeometry(profile, 32);
  const pos = geo.attributes.position;
  const colors: number[] = [];
  const innerDark = new THREE.Color('#8d5753');
  const sunlitLip = new THREE.Color('#f0ab8e');
  const outerBlend = new THREE.Color('#dda087');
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

    // Blend vertex colors: dark dusty bowl -> sunlit raised lip -> outer terracotta
    if (rad < 0.72) {
      tmp.copy(innerDark).lerp(sunlitLip, Math.pow(rad / 0.72, 1.8) * 0.7);
    } else if (rad < 1.0) {
      tmp.copy(innerDark).lerp(sunlitLip, 0.7 + ((rad - 0.72) / 0.28) * 0.3);
    } else {
      tmp.copy(sunlitLip).lerp(outerBlend, Math.min(1, (rad - 1.0) / 0.38));
    }
    colors.push(tmp.r, tmp.g, tmp.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  cachedCraterGeo = geo;
  return cachedCraterGeo;
}

export function FloatingIsland() {
  const sandTex = useMemo(() => getSandTextures(), []);
  const rockTex = useMemo(() => getRockTextures(), []);
  const stoneTex = useMemo(() => getStoneBrickTextures(), []);
  const rockGeo = useMemo(() => getSculptedRockGeo(), []);
  const craterGeo = useMemo(() => getMoonCraterGeo(), []);
  const trailCoreMats = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  const trailGlowMats = useRef<(THREE.MeshBasicMaterial | null)[]>([]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    trailCoreMats.current.forEach((m, i) => {
      if (m) m.emissiveIntensity = 1.45 + Math.sin(t * 2.2 + i * 0.9) * 0.35;
    });
    trailGlowMats.current.forEach((m, i) => {
      if (m) m.opacity = 0.24 + Math.sin(t * 2.2 + i * 0.9) * 0.08;
    });
  });

  // Construct organic multi-ring top terrain + tapered rocky floating underside with clean UVs
  const { topGeometry, bottomGeometry } = useMemo(() => {
    const radialSegs = 64;
    const rings = 20;

    // Top surface geometry
    const topPos: number[] = [0, getTerrainHeight(0, 0), 0];
    const topUvs: number[] = [0, 0];
    const topColors: number[] = [];
    const topIndices: number[] = [];

    const peachColor = new THREE.Color('#eba98d');
    const warmSand = new THREE.Color('#e3977b');
    const ridgeCoral = new THREE.Color('#d77f67');
    const lavenderTint = new THREE.Color('#b08fc9');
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
        topUvs.push(x * 0.065, z * 0.065);

        // Subtle vertex color modulation for claymation warmth & lavender edge crevices
        const elev = Math.max(0, Math.min(1, y / 4.2));
        tmpColor.copy(peachColor).lerp(warmSand, Math.sin(x * 0.2) * 0.25 + 0.25);
        tmpColor.lerp(ridgeCoral, elev * 0.45);
        const edgeMix = frac > 0.86 ? (frac - 0.86) / 0.14 : 0;
        tmpColor.lerp(lavenderTint, edgeMix * 0.22);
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
    const underTop = new THREE.Color('#c86c5a');
    const underDeep = new THREE.Color('#6f4a6b');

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
      {/* Main sculpted peach sand terrain with HD lunar regolith micro-craters & normal relief */}
      <mesh geometry={topGeometry} receiveShadow castShadow>
        <meshStandardMaterial
          vertexColors
          map={sandTex.map}
          normalMap={sandTex.normalMap}
          normalScale={new THREE.Vector2(0.95, 0.95)}
          roughnessMap={sandTex.roughnessMap}
          roughness={0.88}
          metalness={0.02}
          envMapIntensity={0.68}
        />
      </mesh>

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
            position={[c.x, y - 0.02, c.z]}
            rotation={[tiltX, idx * 1.15, tiltZ]}
            scale={[c.r, c.d, c.r]}
            geometry={craterGeo}
            receiveShadow
            castShadow
          >
            <meshStandardMaterial
              vertexColors
              map={sandTex.map}
              normalMap={sandTex.normalMap}
              normalScale={new THREE.Vector2(0.9, 0.9)}
              roughnessMap={sandTex.roughnessMap}
              roughness={0.9}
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
          normalScale={new THREE.Vector2(0.95, 0.95)}
          roughnessMap={rockTex.roughnessMap}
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

      {/* Scattered clay pebbles with tactile stone normal relief */}
      {PEBBLES.map((p, idx) => (
        <mesh
          key={idx}
          position={[p.x, getTerrainHeight(p.x, p.z) + p.s * 0.3, p.z]}
          scale={[p.s * 1.15, p.s * 0.72, p.s]}
          geometry={rockGeo}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial
            color={p.c}
            map={rockTex.map}
            normalMap={rockTex.normalMap}
            normalScale={new THREE.Vector2(0.65, 0.65)}
            roughness={0.9}
          />
        </mesh>
      ))}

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
