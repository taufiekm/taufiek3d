import { Suspense, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Environment, Lightformer, Sparkles, Stars, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { isMobileDevice } from '../../utils/device';
import { CosmicSpace } from './CosmicSpace';

const BOULDER_GLB_URL = `${import.meta.env.BASE_URL}models/boulder-01.glb`;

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

  useFrame((state) => {
    const t = state.clock.elapsedTime % 1800;
    auroraMat1.uniforms.uTime.value = t;
    auroraMat2.uniforms.uTime.value = t + 4.2;
  });

  return (
    <group>
      <color attach="background" args={['#090c1d']} />
      <fogExp2 attach="fog" args={['#141226', 0.0036]} />

      {/* Dramatic golden-hour raking sun + Mars ground bounce + subtle cosmic rim */}
      <ambientLight intensity={0.09} color="#ffdcc2" />
      <hemisphereLight args={['#8fb8f0', '#6e3b2e', 0.48]} />
      <directionalLight
        position={[44, 25, 24]}
        intensity={3.35}
        color="#ffe3ba"
        castShadow
        shadow-mapSize={isMobile ? [1024, 1024] : [4096, 4096]}
        shadow-radius={4}
        shadow-camera-left={-36}
        shadow-camera-right={36}
        shadow-camera-top={36}
        shadow-camera-bottom={-36}
        shadow-camera-near={8}
        shadow-camera-far={125}
        shadow-bias={-0.00025}
        shadow-normalBias={0.028}
      />
      <directionalLight position={[-30, 14, -26]} intensity={0.55} color="#5eead4" />
      <directionalLight position={[14, 10, -32]} intensity={0.24} color="#a78bfa" />

      {/* Physically coherent Mars-twilight HDRI environment reflections */}
      <Environment resolution={isMobile ? 128 : 256} frames={1} environmentIntensity={isMobile ? 0.62 : 0.76}>
        {/* Golden-hour solar disc */}
        <Lightformer
          form="circle"
          intensity={4.5}
          color="#ffdcb0"
          position={[36, 20, 20]}
          scale={10}
          target={[0, 0, 0]}
        />
        {/* Warm horizon sunset band */}
        <Lightformer
          form="rect"
          intensity={1.6}
          color="#f59e6b"
          position={[32, 5, 16]}
          scale={[48, 10, 1]}
          target={[0, 0, 0]}
        />
        {/* Cosmic zenith twilight sky */}
        <Lightformer
          form="rect"
          intensity={1.15}
          color="#4c7bd9"
          position={[0, 30, 0]}
          scale={[52, 52, 1]}
          rotation={[Math.PI / 2, 0, 0]}
        />
        {/* Cyan nebula side rim */}
        <Lightformer
          form="rect"
          intensity={1.35}
          color="#38bdf8"
          position={[-32, 12, -20]}
          scale={[38, 16, 1]}
          target={[0, 0, 0]}
        />
        {/* Warm red-terracotta Mars ground bounce */}
        <Lightformer
          form="rect"
          intensity={1.25}
          color="#9a4a34"
          position={[0, -14, 0]}
          scale={[65, 65, 1]}
          rotation={[-Math.PI / 2, 0, 0]}
        />
        {/* Violet back nebula */}
        <Lightformer
          form="circle"
          intensity={0.95}
          color="#a78bfa"
          position={[12, 12, -32]}
          scale={20}
          target={[0, 0, 0]}
        />
      </Environment>

      {/* 360° creative nebula, Milky Way, ringed planet, moons, spiral galaxy & comets */}
      <CosmicSpace />

      {/* Crisp deep-space starfield */}
      <Stars
        radius={125}
        depth={45}
        count={isMobile ? 1600 : 3200}
        factor={4.0}
        saturation={0.52}
        fade
        speed={0.5}
      />

      {/* Ambient warm golden firefly motes & cool aurora dust sparkles */}
      <Sparkles
        count={isMobile ? 42 : 85}
        scale={[56, 13, 56]}
        position={[0, 5.5, 0]}
        size={3.4}
        speed={0.32}
        opacity={0.72}
        color="#ffe29a"
      />
      <Sparkles
        count={isMobile ? 28 : 52}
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

      {/* Soft glowing nebula halo spheres in the far background */}
      <mesh position={[-38, 12, -48]}>
        <sphereGeometry args={[18, 24, 24]} />
        <meshBasicMaterial color="#14b8a6" transparent opacity={0.055} depthWrite={false} />
      </mesh>
      <mesh position={[34, 14, -46]}>
        <sphereGeometry args={[20, 24, 24]} />
        <meshBasicMaterial color="#8b5cf6" transparent opacity={0.06} depthWrite={false} />
      </mesh>
      <mesh position={[0, -14, -22]}>
        <sphereGeometry args={[26, 24, 24]} />
        <meshBasicMaterial color="#38bdf8" transparent opacity={0.045} depthWrite={false} />
      </mesh>

      {/* Floating photogrammetry asteroid rocks around the island perimeter */}
      <Suspense fallback={null}>
        <PhotogrammetryAsteroids />
      </Suspense>
    </group>
  );
}
