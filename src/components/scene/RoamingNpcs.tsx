import React, { Suspense, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useAnimations, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { getTerrainHeight, resolveSoftObstacles } from '../../utils/terrain';
import { ContactShadowDecal } from './GlowHalo';

export const CAT_WITCH_NPC_URL = `${import.meta.env.BASE_URL}models/cat-witch-npc.glb`;
useGLTF.preload(CAT_WITCH_NPC_URL);

export interface RoamingNpcConfig {
  id: string;
  modelUrl?: string;
  /** Petite world scale so the NPC never blocks the rover (default ~0.92). */
  scale: number;
  /** Initial [x, z] spawn position on the island. */
  startPos: [number, number];
  /** Ground running speed in world units / sec. */
  runSpeed: number;
  /** Swooping flying speed in world units / sec. */
  flySpeed: number;
  /** Probability [0..1] of taking off into magical flight on each new leg. */
  flyChance: number;
  /** Playful roaming waypoints spanning center island & paths between zones. */
  waypoints: [number, number][];
  /** Magic wand sparkle trail color. */
  sparkleColor?: string;
  /** Optional subtle color tint to differentiate extra spawned NPCs. */
  tintColor?: string;
}

// Default roaming network: center plaza, golden trails, & open clearings between all zones
const DEFAULT_PLAY_WAYPOINTS: [number, number][] = [
  [3.2, 13.5],    // East of central trail (near arrival)
  [-3.8, 14.2],   // West of central trail
  [4.8, 6.2],     // Compass Plaza SE
  [-5.2, 6.8],    // Compass Plaza SW (Orbi path)
  [-11.8, 9.6],   // Orbi Trade approach clearing
  [-14.5, 4.8],   // Between Orbi & 14daypilot
  [10.2, 7.6],    // Booka stepping stones clearing
  [15.4, 9.8],    // South of Booka courtyard
  [14.2, -1.2],   // North of Booka clearing
  [-6.8, -0.8],   // 14daypilot trail mid-slope
  [-11.6, -6.2],  // 14daypilot approach hill
  [5.4, -0.6],    // Observatory south trail bend
  [1.6, -3.2],    // Below Observatory ridge
  [9.2, -11.5],   // East ridge between Observatory & Studio
];

// Add more entries here anytime to spawn additional playful roaming NPCs!
export const ROAMING_NPC_CONFIGS: RoamingNpcConfig[] = [
  {
    id: 'cat-witch-1',
    modelUrl: CAT_WITCH_NPC_URL,
    scale: 0.92,
    startPos: [3.2, 13.5],
    runSpeed: 4.2,
    flySpeed: 6.4,
    flyChance: 0.38,
    waypoints: DEFAULT_PLAY_WAYPOINTS,
    sparkleColor: '#fde047',
  },
];

type NpcState = 'run' | 'fly' | 'idle' | 'wave';

interface SparkleMote {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  life: number;
  size: number;
}

const SPARKLE_COUNT = 14;

function normalizeAngle(a: number): number {
  let out = a;
  while (out > Math.PI) out -= Math.PI * 2;
  while (out < -Math.PI) out += Math.PI * 2;
  return out;
}

function lerpAngle(current: number, target: number, alpha: number): number {
  return current + normalizeAngle(target - current) * alpha;
}

function RoamingNpcActor({
  config,
  roverRef,
}: {
  config: RoamingNpcConfig;
  roverRef: React.MutableRefObject<THREE.Group | null>;
}) {
  const modelUrl = config.modelUrl ?? CAT_WITCH_NPC_URL;
  const gltf = useGLTF(modelUrl);

  // Independent skinned clone so spawning multiple NPCs never shares skeleton state
  const clonedScene = useMemo(() => {
    const clone = cloneSkinned(gltf.scene);
    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.frustumCulled = false;
        const srcMat = mesh.material as THREE.MeshStandardMaterial;
        if (srcMat && srcMat.isMeshStandardMaterial) {
          const mat = srcMat.clone();
          if (config.tintColor) {
            mat.color.multiply(new THREE.Color(config.tintColor));
          }
          mat.envMapIntensity = 0.78;
          mat.needsUpdate = true;
          mesh.material = mat;
        }
      }
    });
    return clone;
  }, [gltf.scene, config.tintColor]);

  useEffect(() => {
    return () => {
      clonedScene.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mat = (child as THREE.Mesh).material;
          if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
          else mat?.dispose();
        }
      });
    };
  }, [clonedScene]);

  const rootRef = useRef<THREE.Group | null>(null);
  const modelGroupRef = useRef<THREE.Group | null>(null);
  const shadowRef = useRef<THREE.Group | null>(null);
  const sparkleMeshRef = useRef<THREE.InstancedMesh | null>(null);
  const { actions } = useAnimations(gltf.animations, modelGroupRef);

  const activeAnimRef = useRef<string>('');
  const dummy = useMemo(() => new THREE.Object3D(), []);

  // Zero-rerender mutable AI & flight state
  const aiRef = useRef({
    x: config.startPos[0],
    z: config.startPos[1],
    y: getTerrainHeight(config.startPos[0], config.startPos[1]),
    alt: 0,
    targetAlt: 0,
    yaw: 0,
    bank: 0,
    pitch: 0,
    state: 'run' as NpcState,
    timer: 0,
    waveCooldown: 0,
    wpIndex: 1 % config.waypoints.length,
    wanderSeed: Math.random() * 100,
    flyFreq: 1.8 + Math.random() * 0.6,
    sparkleTimer: 0,
    sparkleCursor: 0,
  });

  const sparklesRef = useRef<SparkleMote[]>(
    Array.from({ length: SPARKLE_COUNT }, () => ({
      x: 0,
      y: -999,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      age: 99,
      life: 1,
      size: 0,
    }))
  );

  const playAnim = (name: 'Idle' | 'Run' | 'Fly' | 'Wave', speed = 1) => {
    const next = actions[name];
    if (!next) return;
    if (activeAnimRef.current === name) {
      next.timeScale = speed;
      return;
    }
    const prevName = activeAnimRef.current;
    const prev = prevName ? actions[prevName] : null;
    if (prev && prev !== next) {
      prev.fadeOut(0.22);
    }
    next.reset().setEffectiveWeight(1).fadeIn(0.22).play();
    next.timeScale = speed;
    activeAnimRef.current = name;
  };

  // Start running immediately on mount
  useEffect(() => {
    playAnim('Run', 1.15);
    return () => {
      Object.values(actions).forEach((a) => a?.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actions]);

  const pickNextLeg = (stateObj: typeof aiRef.current) => {
    const wps = config.waypoints;
    // Choose a different playful waypoint (weighted slightly toward nearby/mid hops for lively pacing)
    let nextIdx = (stateObj.wpIndex + 1 + Math.floor(Math.random() * Math.max(1, wps.length - 1))) % wps.length;
    if (nextIdx === stateObj.wpIndex && wps.length > 1) {
      nextIdx = (nextIdx + 1) % wps.length;
    }
    stateObj.wpIndex = nextIdx;

    if (Math.random() < config.flyChance) {
      stateObj.state = 'fly';
      stateObj.targetAlt = 1.55 + Math.random() * 1.1;
      stateObj.timer = 4.5 + Math.random() * 3.5;
      playAnim('Fly', 1.05);
    } else {
      stateObj.state = 'run';
      stateObj.targetAlt = 0;
      stateObj.timer = 5.5 + Math.random() * 4.5;
      playAnim('Run', 1.15);
    }
  };

  const emitSparkle = (x: number, y: number, z: number, big: boolean) => {
    const st = aiRef.current;
    const m = sparklesRef.current[st.sparkleCursor];
    st.sparkleCursor = (st.sparkleCursor + 1) % SPARKLE_COUNT;
    m.x = x + (Math.random() - 0.5) * 0.25;
    m.y = y + (Math.random() - 0.5) * 0.22;
    m.z = z + (Math.random() - 0.5) * 0.25;
    m.vx = (Math.random() - 0.5) * 0.55;
    m.vy = 0.28 + Math.random() * 0.45;
    m.vz = (Math.random() - 0.5) * 0.55;
    m.age = 0;
    m.life = 0.55 + Math.random() * 0.45;
    m.size = big ? 0.085 + Math.random() * 0.05 : 0.055 + Math.random() * 0.035;
  };

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime + aiRef.current.wanderSeed;
    const st = aiRef.current;
    st.waveCooldown = Math.max(0, st.waveCooldown - delta);

    // Rover awareness: cheerfully face & wave when rover approaches closely, then dart away!
    const rover = roverRef.current;
    if (rover && st.waveCooldown <= 0 && (st.state === 'run' || st.state === 'idle')) {
      const rdx = rover.position.x - st.x;
      const rdz = rover.position.z - st.z;
      const rDist = Math.hypot(rdx, rdz);
      if (rDist < 4.0 && rDist > 0.2) {
        st.state = 'wave';
        st.timer = 1.25;
        st.waveCooldown = 9.0;
        st.targetAlt = 0;
        playAnim('Wave', 1.2);
      }
    }

    const [wx, wz] = config.waypoints[st.wpIndex];
    const dx = wx - st.x;
    const dz = wz - st.z;
    const dist = Math.hypot(dx, dz);

    let desiredBank = 0;
    let desiredPitch = 0;

    if (st.state === 'wave') {
      st.timer -= delta;
      if (rover) {
        const targetYaw = Math.atan2(rover.position.x - st.x, rover.position.z - st.z);
        st.yaw = lerpAngle(st.yaw, targetYaw, Math.min(1, delta * 7.5));
      }
      st.alt = THREE.MathUtils.lerp(st.alt, 0, Math.min(1, delta * 6.0));
      if (st.timer <= 0) {
        // Playfully dash off or burst straight into flying away from the rover
        st.wpIndex = (st.wpIndex + 2) % config.waypoints.length;
        if (Math.random() < 0.65) {
          st.state = 'fly';
          st.targetAlt = 1.75 + Math.random() * 0.85;
          st.timer = 4.5 + Math.random() * 2.5;
          playAnim('Fly', 1.1);
        } else {
          st.state = 'run';
          st.targetAlt = 0;
          st.timer = 5.0;
          playAnim('Run', 1.25);
        }
      }
    } else if (st.state === 'idle') {
      st.timer -= delta;
      st.alt = THREE.MathUtils.lerp(st.alt, 0, Math.min(1, delta * 5.0));
      if (st.timer <= 0) {
        pickNextLeg(st);
      }
    } else {
      const isFlying = st.state === 'fly';
      st.timer -= delta;

      if (dist < (isFlying ? 1.4 : 0.9) || st.timer <= 0) {
        if (!isFlying && Math.random() < 0.35) {
          st.state = 'idle';
          st.timer = 1.4 + Math.random() * 1.2;
          st.targetAlt = 0;
          playAnim('Idle', 1.0);
        } else {
          pickNextLeg(st);
        }
      } else {
        const speed = isFlying ? config.flySpeed : config.runSpeed;
        const baseYaw = Math.atan2(dx, dz);
        // Playful little-kid sine-wave wiggle while running/swooping
        const wiggle = Math.sin(t * (isFlying ? 1.4 : 2.3)) * (isFlying ? 0.22 : 0.16);
        const targetYaw = baseYaw + wiggle * Math.min(1, dist / 3.5);
        const yawDiff = normalizeAngle(targetYaw - st.yaw);
        st.yaw = lerpAngle(st.yaw, targetYaw, Math.min(1, delta * (isFlying ? 3.8 : 6.2)));
        desiredBank = THREE.MathUtils.clamp(-yawDiff * (isFlying ? 0.75 : 0.28), -0.42, 0.42);
        desiredPitch = isFlying ? 0.16 + Math.sin(t * st.flyFreq) * 0.06 : 0.06;

        let nx = st.x + Math.sin(st.yaw) * speed * delta;
        let nz = st.z + Math.cos(st.yaw) * speed * delta;
        if (!isFlying) {
          [nx, nz] = resolveSoftObstacles(nx, nz);
        }
        st.x = nx;
        st.z = nz;

        const targetAlt = isFlying
          ? st.targetAlt + Math.sin(t * st.flyFreq) * 0.38
          : 0;
        st.alt = THREE.MathUtils.lerp(st.alt, targetAlt, Math.min(1, delta * (isFlying ? 2.4 : 6.0)));
      }
    }

    st.bank = THREE.MathUtils.lerp(st.bank, desiredBank, Math.min(1, delta * 6.0));
    st.pitch = THREE.MathUtils.lerp(st.pitch, desiredPitch, Math.min(1, delta * 5.0));

    const groundY = getTerrainHeight(st.x, st.z);
    st.y = groundY + st.alt;

    if (rootRef.current) {
      rootRef.current.position.set(st.x, st.y, st.z);
      rootRef.current.rotation.set(st.pitch, st.yaw, st.bank);
    }

    // Track grounded shadow directly under her feet; shrink & fade naturally as she flies higher
    if (shadowRef.current) {
      const hFrac = Math.max(0.28, 1 - st.alt * 0.24);
      shadowRef.current.position.set(st.x, groundY + 0.035, st.z);
      shadowRef.current.scale.setScalar(hFrac);
    }

    // Emit shimmering magic wand sparkles (frequent during Fly/Wave, subtle while running)
    const emitRate = st.state === 'fly' ? 0.065 : st.state === 'wave' ? 0.095 : st.state === 'run' ? 0.28 : 99;
    st.sparkleTimer += delta;
    if (st.sparkleTimer >= emitRate) {
      st.sparkleTimer = 0;
      const sx = st.x - Math.cos(st.yaw) * 0.24 * config.scale;
      const sz = st.z + Math.sin(st.yaw) * 0.24 * config.scale;
      emitSparkle(sx, st.y + 0.48 * config.scale, sz, st.state === 'fly' || st.state === 'wave');
    }

    // Update pooled sparkle InstancedMesh
    const sm = sparkleMeshRef.current;
    if (sm) {
      const motes = sparklesRef.current;
      for (let i = 0; i < SPARKLE_COUNT; i++) {
        const m = motes[i];
        if (m.age < m.life) {
          m.age += delta;
          m.x += m.vx * delta;
          m.y += m.vy * delta;
          m.z += m.vz * delta;
          const p = m.age / m.life;
          const s = m.size * Math.sin(p * Math.PI);
          dummy.position.set(m.x, m.y, m.z);
          dummy.rotation.set(t * 2.5 + i, t * 1.8 + i, 0);
          dummy.scale.setScalar(Math.max(0.001, s));
        } else {
          dummy.position.set(0, -999, 0);
          dummy.scale.setScalar(0.001);
        }
        dummy.updateMatrix();
        sm.setMatrixAt(i, dummy.matrix);
      }
      sm.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <>
      <group ref={rootRef} position={[config.startPos[0], getTerrainHeight(config.startPos[0], config.startPos[1]), config.startPos[1]]}>
        <group ref={modelGroupRef} scale={config.scale}>
          <primitive object={clonedScene} />
        </group>
      </group>
      {/* Dynamic ground shadow tracking beneath her even during magical flight */}
      <group ref={shadowRef} position={[config.startPos[0], getTerrainHeight(config.startPos[0], config.startPos[1]) + 0.035, config.startPos[1]]}>
        <ContactShadowDecal position={[0, 0, 0]} radius={0.44 * config.scale} opacity={0.38} />
      </group>
      {/* Lightweight magical sparkle trail (1 InstancedMesh draw call, zero pointLights) */}
      <instancedMesh
        ref={sparkleMeshRef}
        args={[undefined, undefined, SPARKLE_COUNT]}
        frustumCulled={false}
        raycast={() => null}
      >
        <octahedronGeometry args={[1, 0]} />
        <meshBasicMaterial
          color={config.sparkleColor ?? '#fde047'}
          transparent
          opacity={0.88}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </instancedMesh>
    </>
  );
}

export function RoamingNpcs({
  roverRef,
  configs = ROAMING_NPC_CONFIGS,
}: {
  roverRef: React.MutableRefObject<THREE.Group | null>;
  configs?: RoamingNpcConfig[];
}) {
  return (
    <Suspense fallback={null}>
      {configs.map((cfg) => (
        <RoamingNpcActor key={cfg.id} config={cfg} roverRef={roverRef} />
      ))}
    </Suspense>
  );
}
