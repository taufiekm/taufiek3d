import { visit } from '../../store/useVisits';
import React, { Component, Suspense, useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { ZONE_BY_ID, ZONES } from '../../data/portfolioData';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import { getTerrainHeight, resolveSoftObstacles } from '../../utils/terrain';
import {
  playArrivalChime,
  playBoostWhoosh,
  updateRoverEngine,
} from '../../utils/sound';
import { roverRuntime, touchInput } from '../../utils/touchInput';
import {
  getContactShadowTexture,
  getDustPuffTexture,
  getGlowSpriteTexture,
  getRoverTrackDecalTexture,
} from '../../utils/proceduralTextures';
import { isMobileDevice } from '../../utils/device';

// Explicit forward orientation alignment for the Tripo GLB rover mesh.
// The Tripo GLB nose faces local +X, so -Math.PI / 2 maps it cleanly onto local +Z (direction of travel).
export const ROVER_YAW_OFFSET = -Math.PI / 2;

function normalizeAngle(angle: number): number {
  let a = angle;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function lerpAngle(current: number, target: number, alpha: number): number {
  const diff = normalizeAngle(target - current);
  return current + diff * alpha;
}

// Styled procedural fallback UFO rover in case GLB loading fails or while streaming
function ProceduralFallbackRover() {
  return (
    <group position={[0, 0.2, 0]}>
      {/* White saucer body */}
      <mesh position={[0, 0.42, 0]} scale={[1.15, 0.48, 1.15]} castShadow receiveShadow>
        <sphereGeometry args={[0.92, 32, 24]} />
        <meshStandardMaterial color="#f6f1ea" roughness={0.38} metalness={0.08} />
      </mesh>
      {/* Red side wings/fins */}
      <mesh position={[-1.08, 0.4, -0.05]} rotation={[0.05, 0.15, -0.18]} castShadow>
        <boxGeometry args={[0.55, 0.1, 0.42]} />
        <meshStandardMaterial color="#d83f3f" roughness={0.42} />
      </mesh>
      <mesh position={[1.08, 0.4, -0.05]} rotation={[0.05, -0.15, 0.18]} castShadow>
        <boxGeometry args={[0.55, 0.1, 0.42]} />
        <meshStandardMaterial color="#d83f3f" roughness={0.42} />
      </mesh>
      {/* Cute front headlights on +Z */}
      <mesh position={[-0.36, 0.5, 0.94]}>
        <sphereGeometry args={[0.11, 16, 16]} />
        <meshStandardMaterial color="#dbeafe" emissive="#93c5fd" emissiveIntensity={1.6} />
      </mesh>
      <mesh position={[0.36, 0.5, 0.94]}>
        <sphereGeometry args={[0.11, 16, 16]} />
        <meshStandardMaterial color="#dbeafe" emissive="#93c5fd" emissiveIntensity={1.6} />
      </mesh>
      {/* Seated character */}
      <group position={[0, 0.65, -0.02]}>
        <mesh position={[0, 0.22, 0]} castShadow>
          <cylinderGeometry args={[0.2, 0.24, 0.44, 16]} />
          <meshStandardMaterial color="#7d7a59" roughness={0.78} />
        </mesh>
        <mesh position={[0, 0.58, 0.02]} castShadow>
          <sphereGeometry args={[0.24, 20, 20]} />
          <meshStandardMaterial color="#f0c8a8" roughness={0.75} />
        </mesh>
        <mesh position={[0, 0.72, -0.03]}>
          <sphereGeometry args={[0.25, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
          <meshStandardMaterial color="#423632" roughness={0.9} />
        </mesh>
      </group>
      {/* Glass dome */}
      <mesh position={[0, 0.68, 0]}>
        <sphereGeometry args={[0.76, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
        <meshPhysicalMaterial
          color="#d8ecff"
          transparent
          opacity={0.38}
          roughness={0.08}
          metalness={0.05}
          transmission={0.2}
        />
      </mesh>
      {/* Red rear antenna */}
      <mesh position={[0.45, 1.32, -0.45]}>
        <cylinderGeometry args={[0.02, 0.02, 1.4, 8]} />
        <meshStandardMaterial color="#c94b3b" roughness={0.4} />
      </mesh>
      <mesh position={[0.45, 2.04, -0.45]}>
        <sphereGeometry args={[0.06, 12, 12]} />
        <meshStandardMaterial color="#f4a261" emissive="#fbbf24" emissiveIntensity={1.2} />
      </mesh>
    </group>
  );
}

class RoverErrorBoundary extends Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(err: unknown) {
    console.warn('UFO rover GLB fallback activated:', err);
  }
  render() {
    if (this.state.hasError) {
      return <ProceduralFallbackRover />;
    }
    return this.props.children;
  }
}

function TripoUfoRoverMesh() {
  const gltf = useGLTF(`${import.meta.env.BASE_URL}models/ufo-rover.glb`, true, true, (loader) => {
    loader.setMeshoptDecoder(MeshoptDecoder);
  });

  const normalized = useMemo(() => {
    const cloned = gltf.scene.clone(true);
    cloned.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(cloned);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const targetHeight = 2.35;
    const scale = size.y > 0.001 ? targetHeight / size.y : 1;

    cloned.scale.setScalar(scale);
    cloned.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);

    cloned.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        const mat = mesh.material as THREE.MeshStandardMaterial;
        if (mat && mat.isMeshStandardMaterial) {
          mat.envMapIntensity = 0.85;
          mat.needsUpdate = true;
        }
      }
    });
    return cloned;
  }, [gltf.scene]);

  return <primitive object={normalized} />;
}

const PARTICLE_VERT = /* glsl */ `
  attribute float aSize;
  attribute float aAlpha;
  attribute float aAngle;
  attribute vec3 aColor;
  uniform float uPixelRatio;
  varying float vAlpha;
  varying float vAngle;
  varying vec3 vColor;

  void main() {
    vAlpha = aAlpha;
    vAngle = aAngle;
    vColor = aColor;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    if (aAlpha <= 0.001) {
      gl_PointSize = 0.0;
    } else {
      gl_PointSize = clamp(aSize * (520.0 * uPixelRatio / max(1.0, -mvPosition.z)), 0.0, 210.0);
    }
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const PARTICLE_FRAG = /* glsl */ `
  uniform sampler2D uMap;
  varying float vAlpha;
  varying float vAngle;
  varying vec3 vColor;

  void main() {
    float c = cos(vAngle);
    float s = sin(vAngle);
    vec2 p = gl_PointCoord - 0.5;
    vec2 uv = vec2(p.x * c - p.y * s, p.x * s + p.y * c) + 0.5;
    if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) discard;
    vec4 tex = texture2D(uMap, uv);
    float a = tex.a * vAlpha;
    if (a < 0.01) discard;
    gl_FragColor = vec4(tex.rgb * vColor, a);
  }
`;

interface DustParticle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  life: number;
  baseSize: number;
  angle: number;
  spin: number;
  isBoost: boolean;
}

interface SparkParticle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  life: number;
  baseSize: number;
}

// Two-layer single-draw-call-per-layer billboard particle trail:
// - Layer A: soft billowing peach-sand lunar dust clouds that expand and fade out
// - Layer B: bright cyan/gold plasma sparks emitted only while boosting
function RoverThrusterTrail({
  roverRef,
}: {
  roverRef: React.MutableRefObject<THREE.Group | null>;
}) {
  const { gl } = useThree();
  const isMobile = useMemo(() => isMobileDevice(), []);
  const dustCount = isMobile ? 48 : 84;
  const sparkCount = isMobile ? 18 : 34;

  const dustSpawnTimerRef = useRef(0);
  const sparkSpawnTimerRef = useRef(0);
  const dustNextRef = useRef(0);
  const sparkNextRef = useRef(0);

  const dustParticles = useMemo<DustParticle[]>(
    () =>
      Array.from({ length: dustCount }, () => ({
        x: 0,
        y: -100,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        age: 99,
        life: 1,
        baseSize: 1.0,
        angle: 0,
        spin: 0,
        isBoost: false,
      })),
    [dustCount]
  );

  const sparkParticles = useMemo<SparkParticle[]>(
    () =>
      Array.from({ length: sparkCount }, () => ({
        x: 0,
        y: -100,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        age: 99,
        life: 0.3,
        baseSize: 0.5,
      })),
    [sparkCount]
  );

  const dustSystem = useMemo(() => {
    const pos = new Float32Array(dustCount * 3);
    const size = new Float32Array(dustCount);
    const alpha = new Float32Array(dustCount);
    const angle = new Float32Array(dustCount);
    const color = new Float32Array(dustCount * 3);

    const palette = [
      new THREE.Color('#ffffff'),
      new THREE.Color('#ffeedd'),
      new THREE.Color('#f5d2b8'),
    ];
    for (let i = 0; i < dustCount; i++) {
      const c = palette[i % palette.length];
      color[i * 3] = c.r;
      color[i * 3 + 1] = c.g;
      color[i * 3 + 2] = c.b;
      pos[i * 3 + 1] = -100;
    }

    const geo = new THREE.BufferGeometry();
    const posAttr = new THREE.BufferAttribute(pos, 3);
    const sizeAttr = new THREE.BufferAttribute(size, 1);
    const alphaAttr = new THREE.BufferAttribute(alpha, 1);
    const angleAttr = new THREE.BufferAttribute(angle, 1);
    posAttr.setUsage(THREE.DynamicDrawUsage);
    sizeAttr.setUsage(THREE.DynamicDrawUsage);
    alphaAttr.setUsage(THREE.DynamicDrawUsage);
    angleAttr.setUsage(THREE.DynamicDrawUsage);

    geo.setAttribute('position', posAttr);
    geo.setAttribute('aSize', sizeAttr);
    geo.setAttribute('aAlpha', alphaAttr);
    geo.setAttribute('aAngle', angleAttr);
    geo.setAttribute('aColor', new THREE.BufferAttribute(color, 3));

    const mat = new THREE.ShaderMaterial({
      vertexShader: PARTICLE_VERT,
      fragmentShader: PARTICLE_FRAG,
      uniforms: {
        uMap: { value: getDustPuffTexture() },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
    });

    return { geo, mat, pos, size, alpha, angle, posAttr, sizeAttr, alphaAttr, angleAttr };
  }, [dustCount]);

  const sparkSystem = useMemo(() => {
    const pos = new Float32Array(sparkCount * 3);
    const size = new Float32Array(sparkCount);
    const alpha = new Float32Array(sparkCount);
    const angle = new Float32Array(sparkCount);
    const color = new Float32Array(sparkCount * 3);

    const colCyan = new THREE.Color('#38e8ff');
    const colGold = new THREE.Color('#fde68a');
    for (let i = 0; i < sparkCount; i++) {
      const c = i % 2 === 0 ? colCyan : colGold;
      color[i * 3] = c.r;
      color[i * 3 + 1] = c.g;
      color[i * 3 + 2] = c.b;
      pos[i * 3 + 1] = -100;
    }

    const geo = new THREE.BufferGeometry();
    const posAttr = new THREE.BufferAttribute(pos, 3);
    const sizeAttr = new THREE.BufferAttribute(size, 1);
    const alphaAttr = new THREE.BufferAttribute(alpha, 1);
    posAttr.setUsage(THREE.DynamicDrawUsage);
    sizeAttr.setUsage(THREE.DynamicDrawUsage);
    alphaAttr.setUsage(THREE.DynamicDrawUsage);

    geo.setAttribute('position', posAttr);
    geo.setAttribute('aSize', sizeAttr);
    geo.setAttribute('aAlpha', alphaAttr);
    geo.setAttribute('aAngle', new THREE.BufferAttribute(angle, 1));
    geo.setAttribute('aColor', new THREE.BufferAttribute(color, 3));

    const mat = new THREE.ShaderMaterial({
      vertexShader: PARTICLE_VERT,
      fragmentShader: PARTICLE_FRAG,
      uniforms: {
        uMap: { value: getGlowSpriteTexture() },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    return { geo, mat, pos, size, alpha, posAttr, sizeAttr, alphaAttr };
  }, [sparkCount]);

  useEffect(() => {
    return () => {
      dustSystem.geo.dispose();
      dustSystem.mat.dispose();
      sparkSystem.geo.dispose();
      sparkSystem.mat.dispose();
    };
  }, [dustSystem, sparkSystem]);

  useFrame((_, rawDelta) => {
    const rover = roverRef.current;
    if (!rover) return;

    const delta = Math.min(rawDelta, 0.05);
    const pr = Math.min(gl.getPixelRatio() || 1, 2);
    dustSystem.mat.uniforms.uPixelRatio.value = pr;
    sparkSystem.mat.uniforms.uPixelRatio.value = pr;

    const { speedRatio, boosting, heading } = roverRuntime;
    const fx = Math.sin(heading);
    const fz = Math.cos(heading);

    // Spawn cinematic paired billowing ground dust clouds while moving (plus gentle hover downwash)
    if (speedRatio > 0.04) {
      dustSpawnTimerRef.current += delta;
      const interval = boosting ? 0.022 : 0.032;
      if (dustSpawnTimerRef.current >= interval) {
        dustSpawnTimerRef.current = 0;
        for (const flank of [-1, 1] as const) {
          const p = dustParticles[dustNextRef.current];
          dustNextRef.current = (dustNextRef.current + 1) % dustCount;

          const side = flank * (0.32 + Math.random() * 0.42);
          const sx = rover.position.x - fx * (0.75 + Math.random() * 0.35) + fz * side;
          const sz = rover.position.z - fz * (0.75 + Math.random() * 0.35) - fx * side;
          const gy = getTerrainHeight(sx, sz);

          p.x = sx;
          p.y = gy + 0.36;
          p.z = sz;
          p.vx = -fx * (0.8 + speedRatio * 0.95) + fz * side * 0.85 + (Math.random() - 0.5) * 0.45;
          p.vz = -fz * (0.8 + speedRatio * 0.95) - fx * side * 0.85 + (Math.random() - 0.5) * 0.45;
          p.vy = 0.55 + Math.random() * 0.5;
          p.age = 0;
          p.life = 1.05 + Math.random() * 0.48;
          p.baseSize = boosting ? 3.2 + Math.random() * 1.1 : 2.55 + Math.random() * 0.9;
          p.angle = Math.random() * Math.PI * 2;
          p.spin = (Math.random() - 0.5) * 1.3;
          p.isBoost = boosting;
        }
      }
    } else if (speedRatio > 0.015) {
      dustSpawnTimerRef.current += delta;
      if (dustSpawnTimerRef.current >= 0.16) {
        dustSpawnTimerRef.current = 0;
        const p = dustParticles[dustNextRef.current];
        dustNextRef.current = (dustNextRef.current + 1) % dustCount;

        const ang = Math.random() * Math.PI * 2;
        const rad = 0.4 + Math.random() * 0.35;
        const sx = rover.position.x + Math.cos(ang) * rad;
        const sz = rover.position.z + Math.sin(ang) * rad;
        const gy = getTerrainHeight(sx, sz);

        p.x = sx;
        p.y = gy + 0.3;
        p.z = sz;
        p.vx = Math.cos(ang) * 0.45;
        p.vz = Math.sin(ang) * 0.45;
        p.vy = 0.38 + Math.random() * 0.22;
        p.age = 0;
        p.life = 0.95 + Math.random() * 0.35;
        p.baseSize = 2.0 + Math.random() * 0.65;
        p.angle = Math.random() * Math.PI * 2;
        p.spin = (Math.random() - 0.5) * 0.9;
        p.isBoost = false;
      }
    }

    // Spawn cyan/gold plasma sparks strictly when boosting
    if (boosting && speedRatio > 0.06) {
      sparkSpawnTimerRef.current += delta;
      if (sparkSpawnTimerRef.current >= 0.016) {
        sparkSpawnTimerRef.current = 0;
        const sp = sparkParticles[sparkNextRef.current];
        sparkNextRef.current = (sparkNextRef.current + 1) % sparkCount;

        const side = (Math.random() - 0.5) * 0.55;
        sp.x = rover.position.x - fx * 0.95 + fz * side;
        sp.y = rover.position.y + 0.24 + (Math.random() - 0.5) * 0.14;
        sp.z = rover.position.z - fz * 0.95 - fx * side;
        sp.vx = -fx * 3.6 + (Math.random() - 0.5) * 0.95;
        sp.vz = -fz * 3.6 + (Math.random() - 0.5) * 0.95;
        sp.vy = (Math.random() - 0.25) * 0.65;
        sp.age = 0;
        sp.life = 0.34 + Math.random() * 0.18;
        sp.baseSize = 1.3 + Math.random() * 0.55;
      }
    }

    // Integrate dust puffs (low-gravity drag + soft vertical hang + expansion + fade-out)
    const drag = Math.exp(-2.4 * delta);
    const vyDrag = Math.exp(-1.1 * delta);
    for (let i = 0; i < dustCount; i++) {
      const p = dustParticles[i];
      const i3 = i * 3;
      if (p.age < p.life) {
        p.age += delta;
        p.vx *= drag;
        p.vz *= drag;
        p.vy *= vyDrag;
        p.x += p.vx * delta;
        p.y += p.vy * delta;
        p.z += p.vz * delta;
        p.angle += p.spin * delta;

        const t = Math.min(1, p.age / p.life);
        dustSystem.pos[i3] = p.x;
        dustSystem.pos[i3 + 1] = p.y;
        dustSystem.pos[i3 + 2] = p.z;
        dustSystem.size[i] = p.baseSize * (0.48 + 1.28 * Math.pow(t, 0.68));
        dustSystem.angle[i] = p.angle;
        const fadeIn = Math.min(1, t / 0.1);
        const fadeOut = Math.pow(1 - t, 1.3);
        dustSystem.alpha[i] = fadeIn * fadeOut * (p.isBoost ? 0.92 : 0.82);
      } else {
        dustSystem.alpha[i] = 0;
        dustSystem.size[i] = 0;
      }
    }
    dustSystem.posAttr.needsUpdate = true;
    dustSystem.sizeAttr.needsUpdate = true;
    dustSystem.alphaAttr.needsUpdate = true;
    dustSystem.angleAttr.needsUpdate = true;

    // Integrate boost sparks (crisp shrinking plasma trail)
    for (let i = 0; i < sparkCount; i++) {
      const sp = sparkParticles[i];
      const i3 = i * 3;
      if (sp.age < sp.life) {
        sp.age += delta;
        sp.x += sp.vx * delta;
        sp.y += sp.vy * delta;
        sp.z += sp.vz * delta;
        const t = Math.min(1, sp.age / sp.life);
        sparkSystem.pos[i3] = sp.x;
        sparkSystem.pos[i3 + 1] = sp.y;
        sparkSystem.pos[i3 + 2] = sp.z;
        sparkSystem.size[i] = sp.baseSize * (1 - t);
        sparkSystem.alpha[i] = (1 - t) * 0.92;
      } else {
        sparkSystem.alpha[i] = 0;
        sparkSystem.size[i] = 0;
      }
    }
    sparkSystem.posAttr.needsUpdate = true;
    sparkSystem.sizeAttr.needsUpdate = true;
    sparkSystem.alphaAttr.needsUpdate = true;
  });

  return (
    <>
      <points
        geometry={dustSystem.geo}
        material={dustSystem.mat}
        frustumCulled={false}
        raycast={() => null}
      />
      <points
        geometry={sparkSystem.geo}
        material={sparkSystem.mat}
        frustumCulled={false}
        raycast={() => null}
      />
    </>
  );
}

export interface RoverControllerProps {
  roverRef: React.MutableRefObject<THREE.Group | null>;
}

export function UfoRover({ roverRef }: RoverControllerProps) {
  const bodyTiltRef = useRef<THREE.Group | null>(null);
  const hoverRingRef = useRef<THREE.Mesh | null>(null);
  const groundShadowRef = useRef<THREE.Mesh | null>(null);
  const shadowMap = useMemo(() => getContactShadowTexture(), []);

  const initialState = usePortfolioStore.getState();
  const posRef = useRef(
    new THREE.Vector3(
      initialState.roverPos[0],
      Math.max(getTerrainHeight(initialState.roverPos[0], initialState.roverPos[2]) + 0.25, initialState.roverPos[1]),
      initialState.roverPos[2]
    )
  );
  const velRef = useRef(new THREE.Vector3(0, 0, 0));
  const headingRef = useRef(initialState.roverHeading);
  const keysRef = useRef<Record<string, boolean>>({});
  const telemetryTimerRef = useRef(0);
  const lastActiveZoneRef = useRef(initialState.activeZone);
  const wasBoostingRef = useRef(false);
  const lastTargetZoneRef = useRef<string | null>(null);

  const { camera } = useThree();
  const hasStarted = usePortfolioStore((s) => s.hasStarted);
  const targetZone = usePortfolioStore((s) => s.targetZone);
  const openOverlay = usePortfolioStore((s) => s.openOverlay);
  const caseStudyProject = usePortfolioStore((s) => s.caseStudyProject);
  const resetCounter = usePortfolioStore((s) => s.resetCounter);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const k = e.key.toLowerCase();
      keysRef.current[k] = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      keysRef.current[k] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  useEffect(() => {
    if (resetCounter > 0) {
      const hub = ZONE_BY_ID.hub;
      posRef.current.set(hub.position[0], getTerrainHeight(hub.position[0], hub.position[2] + 2) + 0.25, hub.position[2] + 2);
      velRef.current.set(0, 0, 0);
      headingRef.current = Math.PI;
    }
  }, [resetCounter]);

  const camForward = useMemo(() => new THREE.Vector3(), []);
  const camRight = useMemo(() => new THREE.Vector3(), []);
  const moveInput = useMemo(() => new THREE.Vector3(), []);
  const toTarget = useMemo(() => new THREE.Vector3(), []);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const keys = keysRef.current;
    const store = usePortfolioStore.getState();

    const controlsLocked = openOverlay !== 'none' || caseStudyProject !== null;

    let boosting = false;
    let manualMoving = false;

    if (hasStarted && !controlsLocked) {
      const up = keys['w'] || keys['arrowup'];
      const down = keys['s'] || keys['arrowdown'];
      const left = keys['a'] || keys['arrowleft'];
      const right = keys['d'] || keys['arrowright'];
      boosting = Boolean(keys['shift']) || touchInput.boost;

      const keyF = (up ? 1 : 0) - (down ? 1 : 0);
      const keyR = (right ? 1 : 0) - (left ? 1 : 0);
      const inputF = Math.abs(touchInput.forward) > 0.08 ? touchInput.forward : keyF;
      const inputR = Math.abs(touchInput.right) > 0.08 ? touchInput.right : keyR;

      if (Math.abs(inputF) > 0.02 || Math.abs(inputR) > 0.02) {
        manualMoving = true;
        if (store.targetZone) {
          store.clearTargetZone();
        }
        camera.getWorldDirection(camForward);
        camForward.y = 0;
        camForward.normalize();
        camRight.crossVectors(camForward, THREE.Object3D.DEFAULT_UP).normalize();

        moveInput
          .set(0, 0, 0)
          .addScaledVector(camForward, inputF)
          .addScaledVector(camRight, inputR);
        const mag = Math.min(1, moveInput.length());
        if (mag > 0.001) moveInput.normalize();

        const maxSpeed = (boosting ? 15.5 : 9.5) * mag;
        velRef.current.lerp(moveInput.multiplyScalar(maxSpeed), 1 - Math.exp(-6.5 * delta));
      }
    }

    // Smooth autopilot when a 3D zone or Mini-Map node is clicked
    if (!manualMoving && targetZone) {
      const zConfig = ZONE_BY_ID[targetZone];
      const destX = zConfig.position[0] + zConfig.dockOffset[0];
      const destZ = zConfig.position[2] + zConfig.dockOffset[2];
      toTarget.set(destX - posRef.current.x, 0, destZ - posRef.current.z);
      const dist = toTarget.length();

      if (dist < 0.65) {
        velRef.current.multiplyScalar(0.8);
        const shouldOpen = store.pendingOpenAfterArrival;
        store.clearTargetZone();
        store.setActiveZone(targetZone);
        visit(targetZone);
        lastActiveZoneRef.current = targetZone;
        if (hasStarted) {
          playArrivalChime(store.audioMuted);
        }
        if (shouldOpen && zConfig.interactiveOverlay !== 'none') {
          store.openZoneOverlay(zConfig.interactiveOverlay);
        }
      } else {
        toTarget.normalize();
        const speed = Math.min(15.5, Math.max(4.2, dist * 1.45));
        boosting = dist > 7;
        velRef.current.lerp(toTarget.multiplyScalar(speed), 1 - Math.exp(-5.0 * delta));
      }
    } else if (!manualMoving) {
      velRef.current.lerp(new THREE.Vector3(0, 0, 0), 1 - Math.exp(-5.5 * delta));
    }

    // Integrate position and respect floating island boundaries & soft rock walls
    const nextX = posRef.current.x + velRef.current.x * delta;
    const nextZ = posRef.current.z + velRef.current.z * delta;
    const [clampedX, clampedZ] = resolveSoftObstacles(nextX, nextZ);
    posRef.current.x = clampedX;
    posRef.current.z = clampedZ;

    const targetGroundY = getTerrainHeight(clampedX, clampedZ);
    const hoverBob = Math.sin(t * 2.8) * 0.075;
    const targetY = targetGroundY + 0.28 + hoverBob;
    posRef.current.y = THREE.MathUtils.lerp(posRef.current.y, targetY, 1 - Math.exp(-8.5 * delta));

    // Trigger one-shot boost whoosh on Shift boost press edge or autopilot takeoff
    if (boosting && !wasBoostingRef.current && hasStarted && !controlsLocked) {
      playBoostWhoosh(store.audioMuted);
    }
    wasBoostingRef.current = boosting;
    if (targetZone && targetZone !== lastTargetZoneRef.current && hasStarted) {
      playBoostWhoosh(store.audioMuted);
    }
    lastTargetZoneRef.current = targetZone;

    // Smooth forward heading interpolation so front windshield/headlights always face travel direction
    const planarSpeed = Math.hypot(velRef.current.x, velRef.current.z);
    const speedRatio = Math.min(1, planarSpeed / 12);
    roverRuntime.speedRatio = speedRatio;
    roverRuntime.boosting = boosting;
    updateRoverEngine(
      speedRatio,
      boosting,
      hasStarted && !controlsLocked && !store.audioMuted
    );
    if (planarSpeed > 0.28) {
      const desiredHeading = Math.atan2(velRef.current.x, velRef.current.z);
      headingRef.current = lerpAngle(headingRef.current, desiredHeading, 1 - Math.exp(-6.2 * delta));
    }
    roverRuntime.heading = headingRef.current;

    // Mount rover root at its current store position immediately on frame 0
    if (roverRef.current) {
      roverRef.current.position.copy(posRef.current);
      roverRef.current.rotation.y = headingRef.current;
    }

    // Subtle playful claymation pitch/roll banking
    if (bodyTiltRef.current) {
      const desiredPitch = Math.min(0.11, planarSpeed * 0.012);
      bodyTiltRef.current.rotation.x = THREE.MathUtils.lerp(
        bodyTiltRef.current.rotation.x,
        desiredPitch,
        1 - Math.exp(-6 * delta)
      );
      bodyTiltRef.current.rotation.z = THREE.MathUtils.lerp(
        bodyTiltRef.current.rotation.z,
        Math.sin(t * 2.1) * 0.025,
        1 - Math.exp(-4 * delta)
      );
    }

    // Glowing thruster/hover ring pulse
    if (hoverRingRef.current) {
      const mat = hoverRingRef.current.material as THREE.MeshStandardMaterial;
      const targetScale = boosting ? 1.24 + Math.sin(t * 14) * 0.08 : 0.96 + Math.sin(t * 4) * 0.05;
      hoverRingRef.current.scale.set(targetScale, targetScale, 1);
      mat.emissiveIntensity = boosting ? 2.1 : 1.15;
    }

    // Dynamic ground contact shadow hugging terrain beneath the hovering rover
    if (groundShadowRef.current) {
      groundShadowRef.current.position.y = targetGroundY + 0.05 - posRef.current.y;
      const s = 1.0 + hoverBob * 0.65;
      groundShadowRef.current.scale.set(s, s, 1);
    }

    // Detect closest zone & throttle telemetry updates for Live Radar Mini-Map (~12.5 Hz)
    telemetryTimerRef.current += delta;
    if (telemetryTimerRef.current > 0.08) {
      telemetryTimerRef.current = 0;
      store.setRoverTelemetry(
        [posRef.current.x, posRef.current.y, posRef.current.z],
        headingRef.current
      );

      let nearest = ZONES[0].id;
      let nearestDist = Infinity;
      for (const z of ZONES) {
        const d = Math.hypot(posRef.current.x - z.position[0], posRef.current.z - z.position[2]);
        if (d < nearestDist) {
          nearestDist = d;
          nearest = z.id;
        }
      }
      if (hasStarted && nearestDist < 9.5 && !targetZone) visit(nearest);
      if (nearestDist < 9.5 && nearest !== lastActiveZoneRef.current && !targetZone) {
        lastActiveZoneRef.current = nearest;
        store.setActiveZone(nearest);
      }
    }
  });

  return (
    <>
      <group
        ref={roverRef}
        position={[initialState.roverPos[0], initialState.roverPos[1], initialState.roverPos[2]]}
        rotation={[0, initialState.roverHeading, 0]}
      >
        {/* Dynamic terrain-hugging soft contact shadow */}
        <mesh
          ref={groundShadowRef}
          position={[0, -0.23, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          raycast={() => null}
        >
          <planeGeometry args={[3.1, 3.1]} />
          <meshBasicMaterial
            map={shadowMap}
            transparent
            opacity={0.42}
            depthWrite={false}
            polygonOffset
            polygonOffsetFactor={-2}
            polygonOffsetUnits={-2}
          />
        </mesh>

        {/* Soft hover glow halo directly under the saucer */}
        <mesh
          ref={hoverRingRef}
          position={[0, -0.14, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <ringGeometry args={[0.45, 1.05, 32]} />
          <meshStandardMaterial
            color="#ffe394"
            emissive="#ffd166"
            emissiveIntensity={1.15}
            transparent
            opacity={0.48}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>

        <group ref={bodyTiltRef}>
          {/* Inner yaw group lets us align the GLB forward axis explicitly */}
          <group rotation={[0, ROVER_YAW_OFFSET, 0]}>
            <RoverErrorBoundary>
              <Suspense fallback={<ProceduralFallbackRover />}>
                <TripoUfoRoverMesh />
              </Suspense>
            </RoverErrorBoundary>
          </group>
        </group>
      </group>

      {/* World-space thruster sparks & warm dust trail */}
      <RoverThrusterTrail roverRef={roverRef} />
      {/* Fading ground hover-scorch / displaced sand imprints */}
      <RoverGroundTracks roverRef={roverRef} />
    </>
  );
}

const TRACK_COUNT = 28;
const TRACK_LIFE = 6.5;

function RoverGroundTracks({
  roverRef,
}: {
  roverRef: React.MutableRefObject<THREE.Group | null>;
}) {
  const meshRef = useRef<THREE.InstancedMesh | null>(null);
  const trackTex = useMemo(() => getRoverTrackDecalTexture(), []);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const lastPosRef = useRef<{ x: number; z: number; init: boolean }>({ x: 0, z: 0, init: false });
  const cursorRef = useRef(0);
  const stampsRef = useRef(
    Array.from({ length: TRACK_COUNT }, () => ({ x: 0, y: -999, z: 0, yaw: 0, age: 99 }))
  );

  useFrame((_, rawDelta) => {
    const mesh = meshRef.current;
    const rover = roverRef.current;
    if (!mesh || !rover) return;
    const delta = Math.min(rawDelta, 0.05);

    const rx = rover.position.x;
    const rz = rover.position.z;
    if (!lastPosRef.current.init) {
      lastPosRef.current = { x: rx, z: rz, init: true };
    } else if (Math.hypot(rx - lastPosRef.current.x, rz - lastPosRef.current.z) >= 1.15) {
      lastPosRef.current.x = rx;
      lastPosRef.current.z = rz;
      const st = stampsRef.current[cursorRef.current];
      cursorRef.current = (cursorRef.current + 1) % TRACK_COUNT;
      st.x = rx;
      st.z = rz;
      st.y = getTerrainHeight(rx, rz) + 0.045;
      st.yaw = roverRuntime.heading;
      st.age = 0;
    }

    const stamps = stampsRef.current;
    for (let i = 0; i < TRACK_COUNT; i++) {
      const st = stamps[i];
      if (st.age < TRACK_LIFE) {
        st.age += delta;
        const frac = 1 - st.age / TRACK_LIFE;
        const sc = 0.72 + frac * 0.45;
        dummy.position.set(st.x, st.y, st.z);
        dummy.rotation.set(-Math.PI / 2, 0, st.yaw);
        dummy.scale.set(sc, sc * 1.15, 1);
      } else {
        dummy.position.set(0, -999, 0);
        dummy.scale.set(0.001, 0.001, 0.001);
      }
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, TRACK_COUNT]}
      frustumCulled={false}
      raycast={() => null}
    >
      <planeGeometry args={[1.35, 1.35]} />
      <meshStandardMaterial
        map={trackTex}
        color="#5a3324"
        transparent
        opacity={0.28}
        roughness={0.98}
        metalness={0}
        depthWrite={false}
        polygonOffset
        polygonOffsetFactor={-1}
        polygonOffsetUnits={-1}
      />
    </instancedMesh>
  );
}
