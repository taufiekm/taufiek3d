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
import { getContactShadowTexture } from '../../utils/proceduralTextures';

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

const TRAIL_COUNT = 28;

interface TrailParticle {
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  age: number;
  life: number;
  size: number;
}

// Single-draw-call world-space thruster sparks (boost) & warm clay dust puffs (cruise)
function RoverThrusterTrail({
  roverRef,
}: {
  roverRef: React.MutableRefObject<THREE.Group | null>;
}) {
  const meshRef = useRef<THREE.InstancedMesh | null>(null);
  const spawnTimerRef = useRef(0);
  const nextIdxRef = useRef(0);

  const particles = useMemo<TrailParticle[]>(
    () =>
      Array.from({ length: TRAIL_COUNT }, () => ({
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        age: 99,
        life: 0.5,
        size: 0.2,
      })),
    []
  );
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const colNormal = useMemo(() => new THREE.Color('#f7c694'), []);
  const colBoost = useMemo(() => new THREE.Color('#38e8ff'), []);
  const colBoostAlt = useMemo(() => new THREE.Color('#fde047'), []);

  useFrame((_, rawDelta) => {
    const mesh = meshRef.current;
    const rover = roverRef.current;
    if (!mesh || !rover) return;

    const delta = Math.min(rawDelta, 0.05);
    const { speedRatio, boosting, heading } = roverRuntime;

    if (speedRatio > 0.08) {
      spawnTimerRef.current += delta;
      const interval = boosting ? 0.022 : 0.055;
      if (spawnTimerRef.current >= interval) {
        spawnTimerRef.current = 0;
        const p = particles[nextIdxRef.current];
        const idx = nextIdxRef.current;
        nextIdxRef.current = (nextIdxRef.current + 1) % TRAIL_COUNT;

        const fx = Math.sin(heading);
        const fz = Math.cos(heading);
        const side = (Math.random() - 0.5) * (boosting ? 0.65 : 0.5);
        p.pos.set(
          rover.position.x - fx * 0.95 + fz * side,
          rover.position.y + 0.14 + Math.random() * 0.16,
          rover.position.z - fz * 0.95 - fx * side
        );
        p.vel.set(
          -fx * (boosting ? 1.8 : 0.6) + (Math.random() - 0.5) * 0.7,
          0.35 + Math.random() * 0.55,
          -fz * (boosting ? 1.8 : 0.6) + (Math.random() - 0.5) * 0.7
        );
        p.age = 0;
        p.life = boosting ? 0.42 + Math.random() * 0.18 : 0.52 + Math.random() * 0.22;
        p.size = boosting ? 1.15 + Math.random() * 0.55 : 0.72 + Math.random() * 0.35;

        if (boosting) {
          mesh.setColorAt(idx, idx % 2 === 0 ? colBoost : colBoostAlt);
        } else {
          mesh.setColorAt(idx, colNormal);
        }
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      }
    }

    for (let i = 0; i < TRAIL_COUNT; i++) {
      const p = particles[i];
      if (p.age < p.life) {
        p.age += delta;
        p.pos.addScaledVector(p.vel, delta);
        const t = Math.min(1, p.age / p.life);
        const s = p.size * (1 - t);
        dummy.position.copy(p.pos);
        dummy.scale.setScalar(s);
        dummy.rotation.set(t * 2.5 + i, t * 3.1, 0);
      } else {
        dummy.position.set(0, -100, 0);
        dummy.scale.setScalar(0);
      }
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, TRAIL_COUNT]} frustumCulled={false}>
      <icosahedronGeometry args={[0.18, 0]} />
      <meshBasicMaterial transparent opacity={0.72} depthWrite={false} toneMapped={false} />
    </instancedMesh>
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

    const controlsLocked = openOverlay !== 'none' || caseStudyProject !== null || store.journalOpen;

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
    </>
  );
}
