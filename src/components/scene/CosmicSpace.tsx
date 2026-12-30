import { Suspense, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { getGlowSpriteTexture } from '../../utils/proceduralTextures';
import { isMobileDevice } from '../../utils/device';

const BOULDER_GLB_URL = `${import.meta.env.BASE_URL}models/boulder-01.glb`;
const BELT_NORMAL_SCALE = new THREE.Vector2(1.2, 1.2);

// One-time pre-baked 1024x512 seamless equirectangular nebula + Milky Way skydome texture
// (replaces heavy per-pixel 3D FBM fragment shader at ~0% ongoing GPU cost)
function createCosmicSkydomeTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Deep midnight-indigo vertical sky gradient (smooth nebula only; crisp pinpoint stars come from Drei <Stars>)
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0.0, '#060817');
  bg.addColorStop(0.45, '#0e0b22');
  bg.addColorStop(0.72, '#091024');
  bg.addColorStop(1.0, '#070918');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Seamless horizontal wrap helper (draws at x, x-w, x+w whenever a cloud nears the seam)
  const drawWrappedEllipse = (
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    rot: number,
    colorStops: [number, string][]
  ) => {
    const offsets = [0];
    if (cx - Math.max(rx, ry) < 0) offsets.push(w);
    if (cx + Math.max(rx, ry) > w) offsets.push(-w);
    for (const ox of offsets) {
      ctx.save();
      ctx.translate(cx + ox, cy);
      ctx.rotate(rot);
      ctx.scale(1, ry / rx);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
      for (const [stop, col] of colorStops) g.addColorStop(stop, col);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  };

  ctx.globalCompositeOperation = 'screen';

  // Soft horizon teal-violet atmospheric aurora lift
  const horizon = ctx.createLinearGradient(0, h * 0.36, 0, h * 0.72);
  horizon.addColorStop(0.0, 'rgba(13, 158, 168, 0)');
  horizon.addColorStop(0.48, 'rgba(26, 128, 152, 0.22)');
  horizon.addColorStop(0.68, 'rgba(117, 61, 199, 0.16)');
  horizon.addColorStop(1.0, 'rgba(9, 12, 29, 0)');
  ctx.fillStyle = horizon;
  ctx.fillRect(0, h * 0.36, w, h * 0.36);

  // Layered deterministic nebula clouds (teal, violet, warm rose)
  let seed = 1337;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const palettes: [string, string][] = [
    ['rgba(13,158,168,0.22)', 'rgba(13,158,168,0)'],
    ['rgba(117,61,199,0.24)', 'rgba(117,61,199,0)'],
    ['rgba(194,71,148,0.16)', 'rgba(194,71,148,0)'],
    ['rgba(56,189,248,0.16)', 'rgba(56,189,248,0)'],
  ];
  for (let i = 0; i < 24; i++) {
    const cx = rand() * w;
    const cy = h * (0.12 + rand() * 0.74);
    const rx = 95 + rand() * 195;
    const ry = 55 + rand() * 115;
    const rot = (rand() - 0.5) * 0.85;
    const [inner, outer] = palettes[i % palettes.length];
    drawWrappedEllipse(cx, cy, rx, ry, rot, [
      [0.0, inner],
      [0.55, inner.replace(/0\.\d+\)$/, '0.07)')],
      [1.0, outer],
    ]);
  }

  // Diagonal luminous Milky Way band with subtle golden core wisps
  for (let i = 0; i < 28; i++) {
    const t = i / 28;
    const cx = t * w;
    const cy = h * (0.5 + Math.sin(t * Math.PI * 2 + 0.6) * 0.22);
    const rx = 85 + rand() * 90;
    const ry = 42 + rand() * 48;
    const rot = Math.cos(t * Math.PI * 2 + 0.6) * 0.55;
    drawWrappedEllipse(cx, cy, rx, ry, rot, [
      [0.0, i % 3 === 0 ? 'rgba(242,184,92,0.14)' : 'rgba(118,162,238,0.18)'],
      [0.55, 'rgba(154,108,228,0.09)'],
      [1.0, 'rgba(0,0,0,0)'],
    ]);
  }

  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

// Rotating spiral galaxy shader for a focal deep-space landmark
const GALAXY_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv * 2.0 - 1.0;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const GALAXY_FRAG = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;

  void main() {
    vec2 p = vUv;
    float r = length(p);
    float angle = atan(p.y, p.x);

    float spin = angle + r * 5.6 - uTime * 0.12;
    float arms = pow(max(0.0, sin(spin * 2.0) * 0.5 + 0.5), 3.0);
    float arms2 = pow(max(0.0, sin(spin * 2.0 + 1.57) * 0.5 + 0.5), 4.0) * 0.45;
    float falloff = smoothstep(1.0, 0.05, r);
    float core = exp(-r * r * 18.0);

    vec3 armCol = mix(vec3(0.22, 0.84, 0.96), vec3(0.74, 0.44, 0.98), clamp(r * 1.3, 0.0, 1.0));
    vec3 coreCol = vec3(1.0, 0.91, 0.72);
    vec3 col = armCol * (arms + arms2) * falloff * 1.2 + coreCol * core * 1.45;
    float alpha = clamp((arms * 0.65 + arms2 * 0.45) * falloff + core * 0.9, 0.0, 1.0) * smoothstep(1.0, 0.7, r);
    gl_FragColor = vec4(col, alpha * 0.72);
  }
`;

// Soft flat aurora halo ring orbiting the island rim (visible from BOTH 3/4 and top-down views)
const RIM_AURORA_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const RIM_AURORA_FRAG = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;

  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    float ang = atan(p.y, p.x);

    float wave1 = sin(ang * 4.0 + uTime * 0.25) * 0.035 + sin(ang * 7.0 - uTime * 0.18) * 0.018;
    float ring = exp(-pow((r - (0.68 + wave1)) * 7.2, 2.0));
    float ring2 = exp(-pow((r - (0.80 - wave1 * 0.8)) * 6.5, 2.0));

    float swirl = 0.55 + 0.45 * sin(ang * 3.0 - uTime * 0.35 + r * 4.0);
    vec3 teal = vec3(0.18, 0.88, 0.78);
    vec3 cyan = vec3(0.24, 0.72, 0.98);
    vec3 violet = vec3(0.62, 0.42, 0.98);

    vec3 col = mix(teal, violet, sin(ang * 2.0 + uTime * 0.2) * 0.5 + 0.5);
    col = mix(col, cyan, ring2 * 0.55);

    float alpha = (ring * 0.42 + ring2 * 0.28) * swirl * smoothstep(0.45, 0.62, r) * smoothstep(1.0, 0.86, r);
    gl_FragColor = vec4(col, alpha);
  }
`;

// Procedural banded planet canvas texture
function createBandedPlanetTexture(palette: string[], seed = 1): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  palette.forEach((c, idx) => {
    grad.addColorStop(idx / (palette.length - 1), c);
  });
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle wavy cloud bands
  for (let i = 0; i < 24; i++) {
    const y = (i / 24) * h;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,248,240,0.16)' : 'rgba(60,36,88,0.14)';
    ctx.lineWidth = 4 + ((i * 7 + seed) % 8);
    ctx.beginPath();
    for (let x = 0; x <= w; x += 16) {
      const yy = y + Math.sin((x / w) * Math.PI * 2 * (1 + (i % 3)) + seed + i) * 6;
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

// Procedural concentric planetary ring texture
function createRingTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size / 2;

  const grad = ctx.createRadialGradient(c, c, c * 0.44, c, c, c);
  grad.addColorStop(0.0, 'rgba(255,220,170,0.0)');
  grad.addColorStop(0.18, 'rgba(255,214,158,0.68)');
  grad.addColorStop(0.32, 'rgba(130,224,242,0.52)');
  grad.addColorStop(0.45, 'rgba(255,232,190,0.14)');
  grad.addColorStop(0.62, 'rgba(198,162,248,0.62)');
  grad.addColorStop(0.84, 'rgba(110,231,218,0.34)');
  grad.addColorStop(1.0, 'rgba(0,0,0,0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// Smooth feathered gradient-alpha meteor streak texture (u=0 faded tail -> u=1 bright head)
function createShootingStarTrailTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 64;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(w, h);
  const data = img.data;

  for (let y = 0; y < h; y++) {
    const v = (y / (h - 1)) * 2 - 1;
    for (let x = 0; x < w; x++) {
      const u = x / (w - 1);
      const along = Math.pow(u, 2.6) * Math.min(1, (1 - u) * 18);
      const widthFactor = 0.22 + 0.78 * Math.pow(u, 1.3);
      const across = Math.exp(-Math.pow(v / widthFactor, 2) * 5.2);
      const alpha = Math.min(1, along * across * 1.15);
      const core = Math.min(
        1,
        Math.exp(-Math.pow(v / (widthFactor * 0.45), 2) * 6.0) * Math.pow(u, 2.8) * 1.4
      );
      const rgb = Math.round((0.82 + 0.18 * core) * 255);
      const idx = (y * w + x) * 4;
      data[idx] = rgb;
      data[idx + 1] = rgb;
      data[idx + 2] = rgb;
      data[idx + 3] = Math.round(alpha * 255);
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

interface ShootingStarSpec {
  start: [number, number, number];
  dir: [number, number, number];
  speed: number;
  period: number;
  offset: number;
  color: string;
}

const SHOOTING_STARS: ShootingStarSpec[] = [
  { start: [-68, 34, -52], dir: [1, -0.32, 0.25], speed: 46, period: 7.5, offset: 0.4, color: '#ffe8a8' },
  { start: [64, 38, -44], dir: [-0.92, -0.38, 0.35], speed: 52, period: 9.2, offset: 3.1, color: '#9df7ff' },
  { start: [-52, 42, 44], dir: [0.85, -0.34, -0.6], speed: 48, period: 11.0, offset: 5.7, color: '#e9d5ff' },
  { start: [28, 46, -68], dir: [-0.65, -0.45, 0.55], speed: 56, period: 8.6, offset: 2.0, color: '#fff3c4' },
  { start: [-46, 26, -62], dir: [0.95, -0.22, 0.4], speed: 44, period: 10.4, offset: 6.9, color: '#7dd3fc' },
];

interface BeltRockItem {
  angle: number;
  r: number;
  y: number;
  s: number;
  rot: [number, number, number];
}

// Single-draw-call orbiting outer asteroid belt built from real photogrammetry boulder-01.glb
function PhotogrammetryAsteroidBelt({ beltRocks }: { beltRocks: BeltRockItem[] }) {
  const gltf = useGLTF(BOULDER_GLB_URL);
  const meshRef = useRef<THREE.InstancedMesh | null>(null);

  const boulderMesh = useMemo<THREE.Mesh | null>(() => {
    let found: THREE.Mesh | null = null;
    gltf.scene.traverse((child) => {
      if (!found && (child as THREE.Mesh).isMesh) found = child as THREE.Mesh;
    });
    return found;
  }, [gltf.scene]);

  const rockMat = useMemo(() => {
    const raw = boulderMesh?.material;
    const src = (Array.isArray(raw) ? raw[0] : raw) as THREE.MeshStandardMaterial | undefined;
    return new THREE.MeshStandardMaterial({
      color: new THREE.Color('#ffffff'),
      map: src?.map ?? null,
      normalMap: src?.normalMap ?? null,
      normalScale: BELT_NORMAL_SCALE,
      roughnessMap: src?.roughnessMap ?? null,
      roughness: 0.92,
      metalness: 0.02,
      side: THREE.DoubleSide,
      envMapIntensity: 0.55,
      fog: false,
    });
  }, [boulderMesh]);

  useEffect(() => {
    return () => {
      rockMat.dispose();
    };
  }, [rockMat]);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const palette = [
      new THREE.Color('#f5ccb8'),
      new THREE.Color('#efc4b2'),
      new THREE.Color('#ffd8c6'),
      new THREE.Color('#e6b8a2'),
    ];
    for (let i = 0; i < beltRocks.length; i++) {
      const b = beltRocks[i];
      dummy.position.set(Math.cos(b.angle) * b.r, b.y, Math.sin(b.angle) * b.r);
      dummy.rotation.set(b.rot[0], b.rot[1], b.rot[2]);
      dummy.scale.set(b.s * 1.45, b.s * 1.05, b.s * 1.25);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, palette[i % palette.length]);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [beltRocks]);

  if (!boulderMesh) return null;

  return (
    <instancedMesh
      ref={meshRef}
      args={[boulderMesh.geometry, rockMat, beltRocks.length]}
      frustumCulled={false}
      raycast={() => null}
    />
  );
}

export function CosmicSpace() {
  const isMobile = useMemo(() => isMobileDevice(), []);
  const glowTex = useMemo(() => getGlowSpriteTexture(), []);
  const skydomeTex = useMemo(() => createCosmicSkydomeTexture(), []);
  const skydomeRef = useRef<THREE.Mesh | null>(null);

  const galaxyMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 } },
        vertexShader: GALAXY_VERT,
        fragmentShader: GALAXY_FRAG,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        fog: false,
      }),
    []
  );

  const rimAuroraMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 } },
        vertexShader: RIM_AURORA_VERT,
        fragmentShader: RIM_AURORA_FRAG,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        fog: false,
      }),
    []
  );

  const gasGiantTex = useMemo(
    () =>
      createBandedPlanetTexture(
        ['#4f3d7a', '#a984d4', '#f2a88c', '#d87b75', '#8f72c4', '#3f3469'],
        4
      ),
    []
  );
  const iceMoonTex = useMemo(
    () =>
      createBandedPlanetTexture(
        ['#436a8a', '#7cc7d9', '#c8f2f5', '#8ecae6', '#567ea2'],
        11
      ),
    []
  );
  const warmPlanetTex = useMemo(
    () =>
      createBandedPlanetTexture(
        ['#6b3d4a', '#cf7c66', '#f2b88f', '#c96f5b', '#7b4658'],
        19
      ),
    []
  );
  const ringTex = useMemo(() => createRingTexture(), []);
  const trailTex = useMemo(() => createShootingStarTrailTexture(), []);

  useEffect(() => {
    return () => {
      skydomeTex.dispose();
      gasGiantTex.dispose();
      iceMoonTex.dispose();
      warmPlanetTex.dispose();
      ringTex.dispose();
      trailTex.dispose();
    };
  }, [skydomeTex, gasGiantTex, iceMoonTex, warmPlanetTex, ringTex, trailTex]);
  const normalizedDirs = useMemo(
    () => SHOOTING_STARS.map((s) => new THREE.Vector3(...s.dir).normalize()),
    []
  );

  // Orbiting outer asteroid belt specks
  const beltRef = useRef<THREE.Group | null>(null);
  const gasGiantRef = useRef<THREE.Mesh | null>(null);
  const ringRef = useRef<THREE.Mesh | null>(null);
  const starRefs = useRef<(THREE.Group | null)[]>([]);
  const starTrailRefs = useRef<(THREE.Group | null)[]>([]);
  const starTrailMatARefs = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const starTrailMatBRefs = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const starHeadCoreRefs = useRef<(THREE.SpriteMaterial | null)[]>([]);
  const starHeadHaloRefs = useRef<(THREE.SpriteMaterial | null)[]>([]);

  const beltRocks = useMemo(() => {
    const items: { angle: number; r: number; y: number; s: number; rot: [number, number, number] }[] = [];
    for (let i = 0; i < 38; i++) {
      const angle = (i / 38) * Math.PI * 2 + (i % 3) * 0.08;
      const r = 49 + (i % 5) * 5.0 + Math.sin(i * 2.1) * 3.0;
      const y = -8 + Math.sin(i * 1.7) * 11.5;
      const s = 0.34 + (i % 4) * 0.2;
      items.push({ angle, r, y, s, rot: [i * 0.5, i * 0.9, i * 0.3] });
    }
    return items;
  }, []);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime % 1800;
    galaxyMat.uniforms.uTime.value = t;
    rimAuroraMat.uniforms.uTime.value = t;

    if (skydomeRef.current) skydomeRef.current.rotation.y += delta * 0.004;
    if (beltRef.current) beltRef.current.rotation.y += delta * 0.018;
    if (gasGiantRef.current) gasGiantRef.current.rotation.y += delta * 0.04;
    if (ringRef.current) ringRef.current.rotation.z += delta * 0.015;

    SHOOTING_STARS.forEach((spec, idx) => {
      const grp = starRefs.current[idx];
      if (!grp) return;
      const localT = (t + spec.offset) % spec.period;
      const activeDur = 1.85;
      if (localT < activeDur) {
        const d = localT * spec.speed;
        const nDir = normalizedDirs[idx];
        grp.visible = true;
        grp.position.set(
          spec.start[0] + nDir.x * d,
          spec.start[1] + nDir.y * d,
          spec.start[2] + nDir.z * d
        );
        const progress = localT / activeDur;
        const fade = Math.pow(Math.sin(progress * Math.PI), 0.78);
        grp.lookAt(
          grp.position.x + nDir.x,
          grp.position.y + nDir.y,
          grp.position.z + nDir.z
        );

        const trailGrp = starTrailRefs.current[idx];
        if (trailGrp) {
          trailGrp.scale.set(1, 0.8 + fade * 0.35, 0.45 + fade * 0.7);
        }
        const matA = starTrailMatARefs.current[idx];
        if (matA) matA.opacity = fade * 0.86;
        const matB = starTrailMatBRefs.current[idx];
        if (matB) matB.opacity = fade * 0.86;
        const coreMat = starHeadCoreRefs.current[idx];
        if (coreMat) coreMat.opacity = fade * 0.95;
        const haloMat = starHeadHaloRefs.current[idx];
        if (haloMat) haloMat.opacity = fade * 0.44;
      } else {
        grp.visible = false;
      }
    });
  });

  return (
    <group>
      {/* Pre-baked 360° nebula + Milky Way skydome (gently rotating at ~0% GPU cost) */}
      <mesh ref={skydomeRef} raycast={() => null}>
        <sphereGeometry args={[175, isMobile ? 24 : 32, isMobile ? 16 : 24]} />
        <meshBasicMaterial map={skydomeTex} side={THREE.BackSide} depthWrite={false} fog={false} />
      </mesh>

      {/* Island-hugging translucent teal-violet aurora halo (stunning from top-down & 3/4) */}
      <mesh position={[0, -2.4, 0]} rotation={[-Math.PI / 2, 0, 0]} material={rimAuroraMat} raycast={() => null}>
        <planeGeometry args={[128, 128]} />
      </mesh>
      <mesh position={[0, 1.8, -2]} rotation={[-Math.PI / 2 + 0.12, 0.18, 0]} material={rimAuroraMat} raycast={() => null}>
        <planeGeometry args={[114, 114]} />
      </mesh>

      {/* Rotating spiral galaxy high in the northern sky */}
      <mesh position={[22, 42, -118]} rotation={[0.42, -0.25, 0.35]} material={galaxyMat} raycast={() => null}>
        <planeGeometry args={[62, 62]} />
      </mesh>

      {/* Hero Ringed Pastel Gas Giant (northwest horizon) */}
      <group position={[-84, 28, -96]}>
        <mesh ref={gasGiantRef} raycast={() => null}>
          <sphereGeometry args={[11.5, 40, 28]} />
          <meshStandardMaterial
            map={gasGiantTex}
            emissive="#8a63b8"
            emissiveIntensity={0.28}
            roughness={0.85}
            fog={false}
          />
        </mesh>
        {/* Atmospheric halo */}
        <sprite scale={[32, 32, 1]} raycast={() => null}>
          <spriteMaterial
            map={glowTex}
            color="#c084fc"
            transparent
            opacity={0.26}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            fog={false}
          />
        </sprite>
        {/* Translucent tilted golden-cyan planetary rings */}
        <mesh ref={ringRef} rotation={[Math.PI * 0.36, 0.22, -0.24]} raycast={() => null}>
          <ringGeometry args={[14.2, 25.5, 64]} />
          <meshBasicMaterial
            map={ringTex}
            transparent
            opacity={0.85}
            depthWrite={false}
            side={THREE.DoubleSide}
            blending={THREE.AdditiveBlending}
            fog={false}
          />
        </mesh>
      </group>

      {/* Luminous Ice Moon (northeast horizon) */}
      <group position={[86, 30, -82]}>
        <mesh raycast={() => null}>
          <sphereGeometry args={[5.8, 32, 24]} />
          <meshStandardMaterial
            map={iceMoonTex}
            emissive="#38bdf8"
            emissiveIntensity={0.34}
            roughness={0.78}
            fog={false}
          />
        </mesh>
        <sprite scale={[19, 19, 1]} raycast={() => null}>
          <spriteMaterial
            map={glowTex}
            color="#67e8f9"
            transparent
            opacity={0.34}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            fog={false}
          />
        </sprite>
      </group>

      {/* Opposite-horizon planets so 360° camera orbiting is always scenic */}
      <group position={[88, -4, 78]}>
        <mesh raycast={() => null}>
          <sphereGeometry args={[8.5, 32, 24]} />
          <meshStandardMaterial
            map={warmPlanetTex}
            emissive="#e07a5f"
            emissiveIntensity={0.25}
            roughness={0.86}
            fog={false}
          />
        </mesh>
        <sprite scale={[24, 24, 1]} raycast={() => null}>
          <spriteMaterial
            map={glowTex}
            color="#fda4af"
            transparent
            opacity={0.2}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            fog={false}
          />
        </sprite>
      </group>

      <group position={[-90, -6, 70]}>
        <mesh raycast={() => null}>
          <sphereGeometry args={[4.4, 24, 20]} />
          <meshStandardMaterial
            map={iceMoonTex}
            color="#c4b5fd"
            emissive="#8b5cf6"
            emissiveIntensity={0.32}
            roughness={0.82}
            fog={false}
          />
        </mesh>
        <sprite scale={[14, 14, 1]} raycast={() => null}>
          <spriteMaterial
            map={glowTex}
            color="#a78bfa"
            transparent
            opacity={0.28}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            fog={false}
          />
        </sprite>
      </group>

      {/* Slowly orbiting distant photogrammetry asteroid belt (1 InstancedMesh draw call) */}
      <group ref={beltRef}>
        <Suspense fallback={null}>
          <PhotogrammetryAsteroidBelt beltRocks={beltRocks} />
        </Suspense>
      </group>

      {/* Smooth feathered shooting stars streaking across the deep-space sky */}
      {SHOOTING_STARS.map((spec, idx) => (
        <group
          key={idx}
          ref={(el) => {
            starRefs.current[idx] = el;
          }}
          visible={false}
        >
          {/* Bright compact comet head core */}
          <sprite scale={[1.85, 1.85, 1]} raycast={() => null}>
            <spriteMaterial
              ref={(el) => {
                starHeadCoreRefs.current[idx] = el;
              }}
              map={glowTex}
              color="#ffffff"
              transparent
              opacity={0}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
              fog={false}
            />
          </sprite>
          {/* Soft tinted outer head halo */}
          <sprite scale={[3.8, 3.8, 1]} raycast={() => null}>
            <spriteMaterial
              ref={(el) => {
                starHeadHaloRefs.current[idx] = el;
              }}
              map={glowTex}
              color={spec.color}
              transparent
              opacity={0}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
              fog={false}
            />
          </sprite>
          {/* Crossed feathered gradient-alpha trail ribbons extending along -Z */}
          <group
            ref={(el) => {
              starTrailRefs.current[idx] = el;
            }}
          >
            <mesh position={[0, 0, -7.25]} rotation={[0, -Math.PI / 2, 0]} raycast={() => null}>
              <planeGeometry args={[14.5, 1.25]} />
              <meshBasicMaterial
                ref={(el) => {
                  starTrailMatARefs.current[idx] = el;
                }}
                map={trailTex}
                color={spec.color}
                transparent
                opacity={0}
                depthWrite={false}
                blending={THREE.AdditiveBlending}
                side={THREE.DoubleSide}
                fog={false}
              />
            </mesh>
            <group rotation={[0, 0, Math.PI / 2]}>
              <mesh position={[0, 0, -7.25]} rotation={[0, -Math.PI / 2, 0]} raycast={() => null}>
                <planeGeometry args={[14.5, 1.25]} />
                <meshBasicMaterial
                  ref={(el) => {
                    starTrailMatBRefs.current[idx] = el;
                  }}
                  map={trailTex}
                  color={spec.color}
                  transparent
                  opacity={0}
                  depthWrite={false}
                  blending={THREE.AdditiveBlending}
                  side={THREE.DoubleSide}
                  fog={false}
                />
              </mesh>
            </group>
          </group>
        </group>
      ))}
    </group>
  );
}
