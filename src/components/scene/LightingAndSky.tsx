import { Suspense, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Environment, Sparkles, Stars, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { isMobileDevice } from '../../utils/device';
import { CosmicSpace } from './CosmicSpace';

const BOULDER_GLB_URL = `${import.meta.env.BASE_URL}models/boulder-01.glb`;
const HDRI_URL = `${import.meta.env.BASE_URL}hdri/mars-twilight-1k.hdr`;

const HEIGHT_FOG_VERTEX = /* glsl */ `
  varying vec3 vWorldPos;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const HEIGHT_FOG_FRAGMENT = /* glsl */ `
  uniform float uTime;
  varying vec3 vWorldPos;

  float hash21(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.23);
    return fract(p.x * p.y);
  }

  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    return mix(
      mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
      mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  void main() {
    float r = length(vWorldPos.xz);
    float innerFade = smoothstep(26.0, 34.0, r);
    float outerFade = 1.0 - smoothstep(50.0, 64.0, r);
    float ring = innerFade * outerFade;
    if (ring <= 0.002) discard;

    vec2 drift1 = vWorldPos.xz * 0.065 + vec2(uTime * 0.018, -uTime * 0.012);
    vec2 drift2 = vWorldPos.xz * 0.13 - vec2(uTime * 0.011, uTime * 0.016);
    float n = vnoise(drift1) * 0.6 + vnoise(drift2) * 0.4;
    float mist = smoothstep(0.28, 0.85, n);

    vec2 dir = normalize(vWorldPos.xz + 0.0001);
    float sunSide = clamp(dot(dir, normalize(vec2(44.0, 24.0))) * 0.5 + 0.5, 0.0, 1.0);
    vec3 coolMist = vec3(0.23, 0.31, 0.51);
    vec3 warmMist = vec3(0.85, 0.545, 0.40);
    vec3 col = mix(coolMist, warmMist, pow(sunSide, 1.45));

    float alpha = ring * (0.35 + 0.65 * mist) * 0.26;
    gl_FragColor = vec4(col, alpha);
  }
`;

const AURORA_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const AURORA_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  varying vec2 vUv;

  void main() {
    float wave = sin(vUv.x * 14.0 + uTime * 0.35) * 0.5 + 0.5;
    float shimmer = sin(vUv.x * 26.0 - uTime * 0.55 + vUv.y * 4.0) * 0.5 + 0.5;
    float edgeFadeX = smoothstep(0.0, 0.22, vUv.x) * (1.0 - smoothstep(0.78, 1.0, vUv.x));
    float edgeFadeY = smoothstep(0.0, 0.35, vUv.y) * (1.0 - smoothstep(0.55, 1.0, vUv.y));
    float alpha = edgeFadeX * edgeFadeY * (0.34 + 0.30 * wave) * (0.7 + 0.3 * shimmer);
    vec3 color = mix(uColorA, uColorB, wave * 0.7 + vUv.y * 0.3);
    gl_FragColor = vec4(color, alpha * 0.62);
  }
`;

interface AsteroidSpec {
  pos: [number, number, number];
  scale: [number, number, number];
  rot: [number, number, number];
  speed: number;
  phase: number;
  color: string;
}

const ASTEROIDS: AsteroidSpec[] = [
  { pos: [-41, 4.2, 8], scale: [2.1, 1.5, 1.8], rot: [0.3, 0.6, 0.2], speed: 0.4, phase: 0.2, color: '#f5ccb8' },
  { pos: [-46, 1.5, -2], scale: [1.2, 0.95, 1.05], rot: [0.8, 0.2, 0.5], speed: 0.55, phase: 1.4, color: '#efc4b2' },
  { pos: [-37, 6.4, -18], scale: [2.5, 1.8, 2.1], rot: [0.2, 1.1, 0.3], speed: 0.32, phase: 2.1, color: '#ffd8c6' },
  { pos: [-27, 7.8, -37], scale: [1.6, 1.2, 1.45], rot: [0.5, 0.4, 0.9], speed: 0.45, phase: 3.1, color: '#f2c7b4' },
  { pos: [40, 5.8, -22], scale: [2.6, 1.85, 2.1], rot: [0.4, 0.8, 0.1], speed: 0.35, phase: 0.9, color: '#fbd2be' },
  { pos: [47, 2.2, -7], scale: [1.45, 1.1, 1.3], rot: [0.1, 0.5, 0.7], speed: 0.52, phase: 2.7, color: '#f0c4b2' },
  { pos: [42, -2.2, 15], scale: [1.9, 1.45, 1.65], rot: [0.6, 0.2, 0.4], speed: 0.42, phase: 4.0, color: '#f6ceb9' },
  { pos: [34, -5.8, 28], scale: [1.25, 1.0, 1.15], rot: [0.3, 0.9, 0.2], speed: 0.6, phase: 5.1, color: '#edc1af' },
  { pos: [-34, -4.8, 26], scale: [1.75, 1.25, 1.45], rot: [0.7, 0.3, 0.5], speed: 0.38, phase: 1.9, color: '#f4c9b6' },
  { pos: [-19, -7.2, 37], scale: [1.15, 0.9, 1.05], rot: [0.4, 1.2, 0.2], speed: 0.48, phase: 3.8, color: '#eec3b0' },
  { pos: [20, -6.8, 38], scale: [1.38, 1.1, 1.25], rot: [0.2, 0.6, 0.8], speed: 0.44, phase: 0.5, color: '#f3c8b5' },
  { pos: [3, 10.2, -44], scale: [1.95, 1.45, 1.7], rot: [0.5, 0.1, 0.6], speed: 0.3, phase: 2.3, color: '#f9d0bc' },
];

function PhotogrammetryAsteroids() {
  const gltf = useGLTF(BOULDER_GLB_URL);
  const asteroidRefs = useRef<(THREE.Mesh | null)[]>([]);

  const boulderMesh = useMemo<THREE.Mesh | null>(() => {
    let found: THREE.Mesh | null = null;
    gltf.scene.traverse((child) => {
      if (!found && (child as THREE.Mesh).isMesh) found = child as THREE.Mesh;
    });
    return found;
  }, [gltf.scene]);

  const mats = useMemo(() => {
    const src = boulderMesh
      ? (Array.isArray(boulderMesh.material) ? boulderMesh.material[0] : boulderMesh.material) as THREE.MeshStandardMaterial
      : undefined;
    return ASTEROIDS.map((spec) =>
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(spec.color),
        map: src?.map ?? null,
        normalMap: src?.normalMap ?? null,
        normalScale: new THREE.Vector2(1.3, 1.3),
        roughnessMap: src?.roughnessMap ?? null,
        roughness: 0.92,
        metalness: 0.02,
        side: THREE.DoubleSide,
      })
    );
  }, [boulderMesh]);

  useEffect(() => {
    return () => {
      mats.forEach((m) => m.dispose());
    };
  }, [mats]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime % 1800;
    ASTEROIDS.forEach((spec, idx) => {
      const mesh = asteroidRefs.current[idx];
      if (!mesh) return;
      mesh.position.y = spec.pos[1] + Math.sin(t * spec.speed + spec.phase) * 0.45;
      mesh.rotation.y += delta * 0.08 * (idx % 2 === 0 ? 1 : -1);
      mesh.rotation.x += delta * 0.04;
    });
  });

  if (!boulderMesh) return null;

  return (
    <group>
      {ASTEROIDS.map((spec, idx) => (
        <mesh
          key={idx}
          ref={(el) => {
            asteroidRefs.current[idx] = el;
          }}
          geometry={boulderMesh.geometry}
          material={mats[idx]}
          position={spec.pos}
          rotation={spec.rot}
          scale={spec.scale}
        />
      ))}
    </group>
  );
}

export function LightingAndSky() {
  const isMobile = useMemo(() => isMobileDevice(), []);
  const auroraMat1 = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uColorA: { value: new THREE.Color('#2dd4bf') },
          uColorB: { value: new THREE.Color('#818cf8') },
        },
        vertexShader: AURORA_VERTEX,
        fragmentShader: AURORA_FRAGMENT,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      }),
    []
  );

  const auroraMat2 = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uColorA: { value: new THREE.Color('#38bdf8') },
          uColorB: { value: new THREE.Color('#a78bfa') },
        },
        vertexShader: AURORA_VERTEX,
        fragmentShader: AURORA_FRAGMENT,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      }),
    []
  );

  const heightFogMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
        },
        vertexShader: HEIGHT_FOG_VERTEX,
        fragmentShader: HEIGHT_FOG_FRAGMENT,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    []
  );

  useEffect(() => {
    return () => {
      auroraMat1.dispose();
      auroraMat2.dispose();
      heightFogMat.dispose();
    };
  }, [auroraMat1, auroraMat2, heightFogMat]);

  useFrame((state) => {
    const t = state.clock.elapsedTime % 1800;
    auroraMat1.uniforms.uTime.value = t;
    auroraMat2.uniforms.uTime.value = t + 4.2;
    heightFogMat.uniforms.uTime.value = t;
  });

  return (
    <group>
      <color attach="background" args={['#090c1d']} />
      <fogExp2 attach="fog" args={['#120f22', 0.0034]} />

      {/* Dramatic golden-hour raking sun + Mars ground bounce + subtle cosmic rim */}
      <ambientLight intensity={0.09} color="#ffdcc2" />
      <hemisphereLight args={['#9bb6f5', '#6e3b2e', 0.52]} />
      <directionalLight
        position={[44, 25, 24]}
        intensity={3.35}
        color="#ffe3ba"
        castShadow
        shadow-mapSize={isMobile ? [1024, 1024] : [2048, 2048]}
        shadow-radius={4}
        shadow-camera-left={-33}
        shadow-camera-right={33}
        shadow-camera-top={33}
        shadow-camera-bottom={-33}
        shadow-camera-near={8}
        shadow-camera-far={125}
        shadow-bias={-0.00018}
        shadow-normalBias={0.022}
      />
      <directionalLight position={[-30, 14, -26]} intensity={0.55} color="#5eead4" />

      {/* Real Radiance RGBE HDRI environment reflections matching golden-hour Mars twilight */}
      <Suspense fallback={null}>
        <Environment
          files={HDRI_URL}
          environmentIntensity={isMobile ? 0.5 : 0.62}
        />
      </Suspense>

      {/* 360° creative nebula, Milky Way, ringed planet, moons, spiral galaxy & comets */}
      <CosmicSpace />

      {/* Crisp deep-space starfield */}
      <Stars
        radius={125}
        depth={45}
        count={isMobile ? 1600 : 2200}
        factor={4.0}
        saturation={0.52}
        fade
        speed={0.5}
      />

      {/* Ambient warm golden firefly motes & cool aurora dust sparkles */}
      <Sparkles
        count={isMobile ? 42 : 55}
        scale={[56, 13, 56]}
        position={[0, 5.5, 0]}
        size={3.4}
        speed={0.32}
        opacity={0.72}
        color="#ffe29a"
      />
      <Sparkles
        count={isMobile ? 28 : 32}
        scale={[74, 20, 68]}
        position={[0, 7.5, -4]}
        size={4.0}
        speed={0.22}
        opacity={0.55}
        color="#67e8f9"
      />

      {/* Surrounding aurora nebula ribbons matching the teal/violet glow in the references */}
      <mesh
        position={[0, 7.5, -24]}
        rotation={[0.28, 0, 0.06]}
        material={auroraMat1}
      >
        <cylinderGeometry args={[48, 52, 24, 64, 1, true, Math.PI * 0.55, Math.PI * 0.9]} />
      </mesh>
      <mesh
        position={[0, 2.5, -4]}
        rotation={[Math.PI * 0.42, 0.2, -0.15]}
        material={auroraMat2}
      >
        <cylinderGeometry args={[36, 40, 16, 64, 1, true, 0, Math.PI * 2]} />
      </mesh>

      {/* Subtle cliff-edge height fog shroud for atmospheric depth */}
      <mesh
        position={[0, -1.35, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={heightFogMat}
        raycast={() => null}
      >
        <ringGeometry args={[26, 64, 96, 1]} />
      </mesh>

      {/* Floating photogrammetry asteroid rocks around the island perimeter */}
      <Suspense fallback={null}>
        <PhotogrammetryAsteroids />
      </Suspense>
    </group>
  );
}
