import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { ZONE_BY_ID } from '../../../data/portfolioData';
import { getTerrainHeight } from '../../../utils/terrain';
import {
  getBrushedMetalTextures,
  getGlowSpriteTexture,
  getPlasterTextures,
  getWaterRippleTextures,
} from '../../../utils/proceduralTextures';
import { isMobileDevice } from '../../../utils/device';
import { ContactShadowDecal, GlowHalo, GroundingDustSkirt, LightPool } from '../GlowHalo';
import { ZoneInteractable } from './ZoneInteractable';

const TRADE_NORMAL_045 = new THREE.Vector2(0.45, 0.45);
const TRADE_NORMAL_050 = new THREE.Vector2(0.5, 0.5);
const TRADE_NORMAL_055 = new THREE.Vector2(0.55, 0.55);
const TRADE_NORMAL_060 = new THREE.Vector2(0.6, 0.6);
const TRADE_NORMAL_065 = new THREE.Vector2(0.65, 0.65);
const TRADE_NORMAL_075 = new THREE.Vector2(0.75, 0.75);

// 9 OHLCV 3D sample candlesticks: bullish -> pullback -> breakout pattern
const HOLO_CANDLES = [
  { x: -1.4, low: 0.34, high: 0.92, open: 0.44, close: 0.8, vol: 0.2 },
  { x: -1.05, low: 0.62, high: 1.18, open: 0.78, close: 1.06, vol: 0.26 },
  { x: -0.7, low: 0.74, high: 1.14, open: 1.04, close: 0.84, vol: 0.18 },
  { x: -0.35, low: 0.72, high: 1.38, open: 0.82, close: 1.26, vol: 0.32 },
  { x: 0.0, low: 1.06, high: 1.62, open: 1.24, close: 1.5, vol: 0.29 },
  { x: 0.35, low: 1.1, high: 1.58, open: 1.48, close: 1.22, vol: 0.22 },
  { x: 0.7, low: 1.16, high: 1.86, open: 1.24, close: 1.72, vol: 0.36 },
  { x: 1.05, low: 1.54, high: 2.08, open: 1.7, close: 1.96, vol: 0.31 },
  { x: 1.4, low: 1.76, high: 2.28, open: 1.94, close: 2.2, vol: 0.4 },
];

const MINI_TERMINAL_BARS = [
  { x: -0.14, y: -0.05, h: 0.09, bull: true },
  { x: -0.05, y: 0.0, h: 0.11, bull: true },
  { x: 0.04, y: -0.02, h: 0.08, bull: false },
  { x: 0.13, y: 0.05, h: 0.13, bull: true },
];

function AntennaTower({ pos, height = 5.4 }: { pos: [number, number, number]; height?: number }) {
  const metalTex = useMemo(() => getBrushedMetalTextures(), []);
  const glowTex = useMemo(() => getGlowSpriteTexture(), []);
  const beaconMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const beaconHaloRef = useRef<THREE.Sprite | null>(null);
  const phase = useMemo(() => Math.abs(pos[0] * 0.41 + pos[2] * 0.29) % 2.4, [pos]);

  useFrame((state) => {
    const cyc = (state.clock.elapsedTime + phase) % 2.4;
    const pulse = Math.exp(-Math.pow((cyc - 0.3) / 0.15, 2));
    if (beaconMatRef.current) {
      beaconMatRef.current.emissiveIntensity = 0.65 + pulse * 2.4;
    }
    if (beaconHaloRef.current) {
      beaconHaloRef.current.scale.setScalar(0.9 + pulse * 0.95);
      beaconHaloRef.current.material.opacity = 0.18 + pulse * 0.56;
    }
  });

  return (
    <group position={pos}>
      <ContactShadowDecal position={[0, 0.03, 0]} radius={1.25} opacity={0.36} />
      <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.68, 0.92, 0.7, 16]} />
        <meshStandardMaterial
          color="#b4bcc4"
          map={metalTex.map}
          normalMap={metalTex.normalMap}
          normalScale={TRADE_NORMAL_065}
          roughnessMap={metalTex.roughnessMap}
          roughness={0.3}
          metalness={0.76}
          envMapIntensity={1.25}
        />
      </mesh>
      <mesh position={[0, 0.78, 0]} castShadow>
        <cylinderGeometry args={[0.42, 0.65, 0.28, 16]} />
        <meshStandardMaterial
          color="#7b8794"
          map={metalTex.map}
          normalMap={metalTex.normalMap}
          normalScale={TRADE_NORMAL_055}
          roughnessMap={metalTex.roughnessMap}
          roughness={0.3}
          metalness={0.76}
          envMapIntensity={1.25}
        />
      </mesh>
      {/* Lattice spire */}
      <mesh position={[0, height * 0.5 + 0.5, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.26, height, 6]} />
        <meshStandardMaterial
          color="#87929e"
          map={metalTex.map}
          normalMap={metalTex.normalMap}
          normalScale={TRADE_NORMAL_050}
          roughness={0.3}
          metalness={0.76}
          envMapIntensity={1.25}
        />
      </mesh>
      {/* Cross dishes */}
      <mesh position={[0.38, height * 0.68, 0]} rotation={[0, 0, -Math.PI / 2.6]} castShadow>
        <sphereGeometry args={[0.36, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.45]} />
        <meshStandardMaterial color="#cfd7de" roughness={0.45} metalness={0.25} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[-0.36, height * 0.56, 0.12]} rotation={[0, 0.4, Math.PI / 2.4]} castShadow>
        <sphereGeometry args={[0.28, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.45]} />
        <meshStandardMaterial color="#cfd7de" roughness={0.45} metalness={0.25} side={THREE.DoubleSide} />
      </mesh>
      {/* Glowing tip beacon */}
      <mesh position={[0, height + 0.58, 0]}>
        <sphereGeometry args={[0.14, 12, 12]} />
        <meshStandardMaterial
          ref={beaconMatRef}
          color="#fff3b8"
          emissive="#fbbf24"
          emissiveIntensity={2.2}
        />
      </mesh>
      <sprite
        ref={beaconHaloRef}
        position={[0, height + 0.58, 0]}
        scale={[1.4, 1.4, 1]}
        raycast={() => null}
      >
        <spriteMaterial
          map={glowTex}
          color="#ffd166"
          transparent
          opacity={0.5}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
    </group>
  );
}

// Single-draw-call rising cyan/mint/gold data motes inside the Orbi Trade hologram beam
function HoloDataParticles() {
  const meshRef = useRef<THREE.InstancedMesh | null>(null);
  const count = useMemo(() => (isMobileDevice() ? 10 : 18), []);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const specs = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        angle: (i / count) * Math.PI * 2 + (i % 3) * 0.4,
        radius: 0.48 + ((i * 7) % 10) * 0.095,
        speed: 0.19 + ((i * 5) % 7) * 0.025,
        phase: (i * 0.37) % 1,
        spin: 0.8 + (i % 4) * 0.35,
        scale: 0.72 + (i % 3) * 0.28,
      })),
    [count]
  );

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const palette = [
      new THREE.Color('#67e8f9'),
      new THREE.Color('#34d399'),
      new THREE.Color('#fde68a'),
    ];
    for (let i = 0; i < count; i++) {
      mesh.setColorAt(i, palette[i % palette.length]);
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [count]);

  useFrame((state) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const t = state.clock.elapsedTime;
    for (let i = 0; i < count; i++) {
      const p = specs[i];
      const prog = (t * p.speed + p.phase) % 1;
      const y = 0.95 + prog * 2.8;
      const r = p.radius * (0.9 + prog * 0.25);
      const ang = p.angle + t * 0.38;
      const s = p.scale * Math.sin(prog * Math.PI);
      dummy.position.set(Math.cos(ang) * r, y, Math.sin(ang) * r);
      dummy.rotation.set(t * p.spin + i, t * p.spin * 0.7, 0);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, count]}
      raycast={() => null}
      frustumCulled={false}
    >
      <octahedronGeometry args={[0.06, 0]} />
      <meshBasicMaterial
        transparent
        opacity={0.82}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
      />
    </instancedMesh>
  );
}

function TechPod({ pos, warmAccent = '#d9b589' }: { pos: [number, number, number]; warmAccent?: string }) {
  const plasterTex = useMemo(() => getPlasterTextures(), []);
  const metalTex = useMemo(() => getBrushedMetalTextures(), []);
  return (
    <group position={pos}>
      <GroundingDustSkirt position={[0, 0.015, 0]} innerRadius={1.1} radius={1.65} opacity={0.82} />
      <ContactShadowDecal position={[0, 0.03, 0]} radius={1.35} opacity={0.36} />
      <mesh position={[0, 0.92, 0]} castShadow receiveShadow>
        <sphereGeometry args={[1.05, 24, 20]} />
        <meshStandardMaterial
          color="#e5dfd5"
          map={plasterTex.map}
          normalMap={plasterTex.normalMap}
          normalScale={TRADE_NORMAL_050}
          roughnessMap={plasterTex.roughnessMap}
          aoMap={plasterTex.aoMap}
          aoMapIntensity={0.55}
          roughness={0.62}
          metalness={0.08}
        />
      </mesh>
      <mesh position={[0, 0.92, 0]}>
        <torusGeometry args={[1.05, 0.08, 10, 28]} />
        <meshStandardMaterial color={warmAccent} map={metalTex.map} roughness={0.44} metalness={0.32} />
      </mesh>
      <mesh position={[0, 1.98, 0]} castShadow>
        <sphereGeometry args={[0.38, 16, 12]} />
        <meshStandardMaterial
          color="#a6b2bd"
          map={metalTex.map}
          normalMap={metalTex.normalMap}
          normalScale={TRADE_NORMAL_045}
          roughnessMap={metalTex.roughnessMap}
          aoMap={metalTex.aoMap}
          aoMapIntensity={0.55}
          roughness={0.42}
          metalness={0.38}
        />
      </mesh>
      {/* Warm glowing arched window */}
      <mesh position={[0, 0.85, 0.94]}>
        <circleGeometry args={[0.42, 20]} />
        <meshStandardMaterial color="#ffeec4" emissive="#ffbe55" emissiveIntensity={1.6} />
      </mesh>
      {/* Little spire */}
      <mesh position={[0, 2.55, 0]}>
        <cylinderGeometry args={[0.025, 0.035, 0.72, 8]} />
        <meshStandardMaterial color="#87929e" metalness={0.5} roughness={0.4} />
      </mesh>
    </group>
  );
}

export function TradingOutpostZone() {
  const [x, , z] = ZONE_BY_ID.trading.position;
  const y = getTerrainHeight(x, z);
  const metalTex = useMemo(() => getBrushedMetalTextures(), []);
  const waterTex = useMemo(() => getWaterRippleTextures(), []);
  const orbiLogoTex = useMemo(() => {
    const loader = new THREE.TextureLoader();
    const tex = loader.load(`${import.meta.env.BASE_URL}images/orbi-trade-logo.png`);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    return tex;
  }, []);
  const holoChartRef = useRef<THREE.Group | null>(null);
  const holoRingsRef = useRef<THREE.Group | null>(null);
  const liveCandleRefs = useRef<(THREE.Mesh | null)[]>([]);
  const coinRef = useRef<THREE.Group | null>(null);
  const miniBarsRef = useRef<THREE.Group | null>(null);
  const coinOrbitRef = useRef<THREE.Mesh | null>(null);

  const { emaTubeGeo, emaEndPos } = useMemo(() => {
    // Smooth EMA-style curve running just in front of the candle closes
    const pts: THREE.Vector3[] = [];
    let ema = HOLO_CANDLES[0].close;
    const k = 0.45;
    HOLO_CANDLES.forEach((c) => {
      ema = c.close * k + ema * (1 - k);
      pts.push(new THREE.Vector3(c.x, ema + 0.04, 0.16));
    });
    // Extend slightly for breakout arrow tip
    pts.push(new THREE.Vector3(1.66, 2.34, 0.16));
    const curve = new THREE.CatmullRomCurve3(pts);
    const geo = new THREE.TubeGeometry(curve, 36, 0.036, 8, false);
    const endPos: [number, number, number] = [1.74, 2.4, 0.16];
    return { emaTubeGeo: geo, emaEndPos: endPos };
  }, []);

  useEffect(() => {
    return () => {
      emaTubeGeo.dispose();
      orbiLogoTex.dispose();
    };
  }, [emaTubeGeo, orbiLogoTex]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (holoChartRef.current) {
      holoChartRef.current.rotation.y = 0.42 + Math.sin(t * 0.55) * 0.34;
      holoChartRef.current.position.y = 1.35 + Math.sin(t * 1.9) * 0.12;
    }
    if (holoRingsRef.current) {
      if (holoRingsRef.current.children[0]) {
        holoRingsRef.current.children[0].rotation.z += delta * 0.38;
      }
      if (holoRingsRef.current.children[1]) {
        holoRingsRef.current.children[1].rotation.z -= delta * 0.52;
      }
    }
    liveCandleRefs.current.forEach((mesh, idx) => {
      if (mesh) {
        mesh.scale.y = 1 + Math.sin(t * 3.4 + idx * 1.1) * 0.14;
      }
    });
    if (coinRef.current) {
      coinRef.current.rotation.y += delta * 0.85;
      coinRef.current.position.y = 1.75 + Math.sin(t * 2.2) * 0.1;
    }
    if (miniBarsRef.current) {
      miniBarsRef.current.rotation.y -= delta * 0.45;
      miniBarsRef.current.position.y = 1.0 + Math.sin(t * 2.6 + 1.0) * 0.07;
    }
    if (coinOrbitRef.current) {
      coinOrbitRef.current.rotation.z += delta * 0.65;
    }
  });

  return (
    <group position={[x, y, z]}>
      <ZoneInteractable zoneId="trading" radius={6.1} labelY={5.6}>
        {/* Main multi-ribbed circular metallic crystal projector base */}
        <group position={[-0.6, 0, -0.4]}>
          <GroundingDustSkirt position={[0, 0.015, 0]} innerRadius={2.9} radius={3.95} opacity={0.85} />
          <ContactShadowDecal position={[0, 0.03, 0]} radius={3.25} opacity={0.36} />
          <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[2.35, 2.85, 0.7, 24]} />
            <meshStandardMaterial
              color="#7d8a96"
              map={metalTex.map}
              normalMap={metalTex.normalMap}
              normalScale={TRADE_NORMAL_075}
              roughnessMap={metalTex.roughnessMap}
              roughness={0.3}
              metalness={0.76}
              envMapIntensity={1.25}
            />
          </mesh>
          <mesh position={[0, 0.72, 0]} castShadow>
            <cylinderGeometry args={[1.65, 2.15, 0.28, 24]} />
            <meshStandardMaterial
              color="#9aa7b4"
              map={metalTex.map}
              normalMap={metalTex.normalMap}
              normalScale={TRADE_NORMAL_065}
              roughnessMap={metalTex.roughnessMap}
              roughness={0.3}
              metalness={0.76}
              envMapIntensity={1.25}
            />
          </mesh>
          {/* Glowing cyan energy pool ring with ripple texture */}
          <mesh position={[0, 0.87, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[1.38, 32]} />
            <meshStandardMaterial
              color="#aef6ff"
              map={waterTex.map}
              emissive="#22d3ee"
              emissiveIntensity={1.9}
            />
          </mesh>
          {/* Ribbed support legs with glowing cyan slits */}
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const a = (i * Math.PI) / 3;
            return (
              <group key={i} rotation={[0, a, 0]}>
                <RoundedBox args={[0.92, 0.32, 0.42]} radius={0.07} smoothness={3} position={[2.25, 0.42, 0]} rotation={[0, 0, 0.35]} castShadow>
                  <meshStandardMaterial color="#6d7b88" roughness={0.5} metalness={0.4} />
                </RoundedBox>
                <mesh position={[2.38, 0.46, 0]} rotation={[0, 0, 0.35]}>
                  <boxGeometry args={[0.55, 0.08, 0.45]} />
                  <meshStandardMaterial color="#b5f8ff" emissive="#06b6d4" emissiveIntensity={1.8} />
                </mesh>
              </group>
            );
          })}

          {/* Floating 3D Forex & Stocks OHLC Candlestick Hologram */}
          <group ref={holoChartRef} position={[0, 1.35, 0]} rotation={[0, 0.42, 0]}>
            {/* Faint cyan horizontal grid rails */}
            {[0.45, 1.2, 1.95].map((gy, idx) => (
              <mesh key={`grid-${idx}`} position={[0, gy, -0.14]} raycast={() => null}>
                <boxGeometry args={[3.35, 0.022, 0.022]} />
                <meshBasicMaterial
                  color="#38e8ff"
                  transparent
                  opacity={0.42}
                  depthWrite={false}
                />
              </mesh>
            ))}

            {/* Vertical left/right axis frame rails */}
            {[-1.7, 1.7].map((ax, idx) => (
              <mesh key={`axis-${idx}`} position={[ax, 1.15, -0.14]} raycast={() => null}>
                <boxGeometry args={[0.026, 2.35, 0.026]} />
                <meshBasicMaterial
                  color="#38e8ff"
                  transparent
                  opacity={0.38}
                  depthWrite={false}
                />
              </mesh>
            ))}

            {/* Glowing Support (emerald) & Resistance (rose) laser bars */}
            <mesh position={[0, 0.32, -0.06]} raycast={() => null}>
              <boxGeometry args={[3.4, 0.032, 0.032]} />
              <meshStandardMaterial
                color="#34d399"
                emissive="#10b981"
                emissiveIntensity={1.65}
                transparent
                opacity={0.85}
              />
            </mesh>
            <mesh position={[0, 2.18, -0.06]} raycast={() => null}>
              <boxGeometry args={[3.4, 0.032, 0.032]} />
              <meshStandardMaterial
                color="#fb7185"
                emissive="#f43f5e"
                emissiveIntensity={1.65}
                transparent
                opacity={0.85}
              />
            </mesh>

            {/* 9 3D OHLC Candlesticks + bottom volume bars */}
            {HOLO_CANDLES.map((c, idx) => {
              const bull = c.close >= c.open;
              const bodyColor = bull ? '#4ade80' : '#fb7185';
              const emissiveColor = bull ? '#10b981' : '#f43f5e';
              const wickH = Math.max(0.08, c.high - c.low);
              const wickY = (c.high + c.low) / 2;
              const bodyH = Math.max(0.08, Math.abs(c.close - c.open));
              const bodyY = (c.open + c.close) / 2;
              const isLive = idx >= HOLO_CANDLES.length - 3;

              return (
                <group key={`candle-${idx}`} position={[c.x, 0, 0]}>
                  {/* Wick */}
                  <mesh position={[0, wickY, 0]}>
                    <cylinderGeometry args={[0.026, 0.026, wickH, 8]} />
                    <meshStandardMaterial
                      color={bodyColor}
                      emissive={emissiveColor}
                      emissiveIntensity={1.5}
                      transparent
                      opacity={0.92}
                    />
                  </mesh>
                  {/* 3D Translucent Glowing Body */}
                  <mesh
                    ref={
                      isLive
                        ? (el) => {
                            liveCandleRefs.current[idx - (HOLO_CANDLES.length - 3)] = el;
                          }
                        : undefined
                    }
                    position={[0, bodyY, 0]}
                  >
                    <boxGeometry args={[0.2, bodyH, 0.2]} />
                    <meshPhysicalMaterial
                      color={bodyColor}
                      emissive={emissiveColor}
                      emissiveIntensity={1.55}
                      transparent
                      opacity={0.88}
                      roughness={0.14}
                    />
                  </mesh>
                  {/* Bottom Volume Bar */}
                  <mesh position={[0, -0.1 + c.vol / 2, 0]}>
                    <boxGeometry args={[0.14, c.vol, 0.14]} />
                    <meshStandardMaterial
                      color={bodyColor}
                      emissive={emissiveColor}
                      emissiveIntensity={0.95}
                      transparent
                      opacity={0.5}
                    />
                  </mesh>
                </group>
              );
            })}

            {/* Glowing Golden 3D EMA Trend Tube + Breakout Arrowhead */}
            <mesh geometry={emaTubeGeo} raycast={() => null}>
              <meshStandardMaterial
                color="#fde68a"
                emissive="#fbbf24"
                emissiveIntensity={2.0}
              />
            </mesh>
            <mesh position={emaEndPos} rotation={[0, 0, -0.62]} raycast={() => null}>
              <coneGeometry args={[0.12, 0.34, 12]} />
              <meshStandardMaterial
                color="#fef08a"
                emissive="#fbbf24"
                emissiveIntensity={2.1}
              />
            </mesh>
          </group>

          {/* Counter-rotating holographic cyan/teal orbit rings */}
          <group ref={holoRingsRef} position={[0, 1.12, 0]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} raycast={() => null}>
              <torusGeometry args={[1.62, 0.024, 8, 48]} />
              <meshStandardMaterial
                color="#7ff4ff"
                emissive="#22d3ee"
                emissiveIntensity={1.6}
                transparent
                opacity={0.78}
              />
            </mesh>
            <mesh rotation={[Math.PI / 2, 0, 0]} raycast={() => null}>
              <torusGeometry args={[1.3, 0.018, 8, 40]} />
              <meshStandardMaterial
                color="#5eead4"
                emissive="#14b8a6"
                emissiveIntensity={1.45}
                transparent
                opacity={0.68}
              />
            </mesh>
          </group>

          {/* Volumetric cyan holo beam + rising data motes + additive halo */}
          <HoloDataParticles />
          <mesh position={[0, 2.35, 0]} raycast={() => null}>
            <cylinderGeometry args={[1.65, 1.15, 3.0, 24, 1, true]} />
            <meshBasicMaterial
              color="#38e8ff"
              transparent
              opacity={0.14}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
              side={THREE.DoubleSide}
            />
          </mesh>
          <GlowHalo position={[0, 2.65, 0]} color="#22d3ee" size={5.2} opacity={0.5} />
          <LightPool position={[0, 0.09, 0]} color="#22d3ee" radius={4.5} opacity={0.32} />
          <pointLight position={[0, 2.8, 0]} color="#38e8ff" intensity={8.0} distance={15} decay={2} />

          {/* Angled Orbi Trade flagship podium signboard clear of ribs, kiosk & rover */}
          <group position={[0.15, 0.72, 3.22]} rotation={[-0.22, 0.14, 0]}>
            {[-0.78, 0.78].map((sx, idx) => (
              <mesh key={`orbi-strut-${idx}`} position={[sx, -0.45, -0.05]} castShadow>
                <cylinderGeometry args={[0.045, 0.055, 0.72, 8]} />
                <meshStandardMaterial color="#5c6876" map={metalTex.map} roughness={0.45} metalness={0.55} />
              </mesh>
            ))}
            {/* Brushed metal outer frame */}
            <RoundedBox args={[2.32, 1.02, 0.09]} radius={0.022} smoothness={2} castShadow receiveShadow>
              <meshStandardMaterial color="#7d8a96" map={metalTex.map} roughness={0.42} metalness={0.52} />
            </RoundedBox>
            {/* Pearl-white illuminated backing plate for authentic crimson/gold/slate contrast */}
            <RoundedBox args={[2.22, 0.92, 0.06]} radius={0.022} smoothness={2} position={[0, 0, 0.025]}>
              <meshStandardMaterial
                color="#f7f5f0"
                emissive="#fffbf2"
                emissiveIntensity={0.22}
                roughness={0.38}
              />
            </RoundedBox>
            {/* Orbi Trade logo decal plane (aspect ratio 2.40:1) */}
            <mesh position={[0, 0, 0.062]}>
              <planeGeometry args={[2.04, 0.85]} />
              <meshStandardMaterial
                map={orbiLogoTex}
                transparent
                alphaTest={0.04}
                roughness={0.35}
              />
            </mesh>
          </group>
        </group>

        {/* Twin signal antenna towers */}
        <AntennaTower pos={[-3.6, 0, -1.9]} height={4.4} />
        <AntennaTower pos={[1.6, 0, -3.1]} height={5.2} />

        {/* Secondary golden holographic cube pedestal */}
        <group position={[2.8, 0, 0.5]}>
          <GroundingDustSkirt position={[0, 0.015, 0]} innerRadius={1.2} radius={1.9} opacity={0.82} />
          <ContactShadowDecal position={[0, 0.03, 0]} radius={1.65} opacity={0.34} />
          <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[1.15, 1.35, 0.44, 16]} />
            <meshStandardMaterial
              color="#7d8996"
              map={metalTex.map}
              normalMap={metalTex.normalMap}
              normalScale={TRADE_NORMAL_060}
              roughnessMap={metalTex.roughnessMap}
              aoMap={metalTex.aoMap}
              aoMapIntensity={0.55}
              roughness={0.46}
              metalness={0.42}
            />
          </mesh>
          <mesh position={[0, 0.46, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.88, 24]} />
            <meshStandardMaterial
              color="#ffe599"
              emissive="#d97706"
              emissiveIntensity={1.05}
            />
          </mesh>
          {/* Floating 3D Forex Coin & Rising Stock Bar Cluster */}
          <group>
            {/* Golden Forex Currency Coin with geometric $ emblem */}
            <group ref={coinRef} position={[0, 1.75, 0]}>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.52, 0.52, 0.11, 24]} />
                <meshPhysicalMaterial
                  color="#c27a18"
                  emissive="#b45309"
                  emissiveIntensity={0.62}
                  transparent
                  opacity={0.86}
                  roughness={0.22}
                  metalness={0.55}
                />
              </mesh>
              <mesh>
                <torusGeometry args={[0.52, 0.045, 10, 28]} />
                <meshStandardMaterial
                  color="#fde68a"
                  emissive="#f59e0b"
                  emissiveIntensity={1.25}
                />
              </mesh>
              {/* Geometric $ emblem (front & back via centered thickness) */}
              <mesh>
                <boxGeometry args={[0.055, 0.58, 0.16]} />
                <meshStandardMaterial
                  color="#fffbeb"
                  emissive="#fef08a"
                  emissiveIntensity={1.35}
                />
              </mesh>
              <mesh position={[0, 0.1, 0]} rotation={[0, 0, Math.PI / 2]}>
                <torusGeometry args={[0.1, 0.028, 8, 16, Math.PI * 1.45]} />
                <meshStandardMaterial
                  color="#fffbeb"
                  emissive="#fef08a"
                  emissiveIntensity={1.35}
                />
              </mesh>
              <mesh position={[0, -0.1, 0]} rotation={[0, 0, -Math.PI / 2]}>
                <torusGeometry args={[0.1, 0.028, 8, 16, Math.PI * 1.45]} />
                <meshStandardMaterial
                  color="#fffbeb"
                  emissive="#fef08a"
                  emissiveIntensity={1.35}
                />
              </mesh>
            </group>

            {/* Thin tilted golden orbit ring */}
            <mesh ref={coinOrbitRef} position={[0, 1.75, 0]} rotation={[0.4, 0, 0.25]} raycast={() => null}>
              <torusGeometry args={[0.78, 0.02, 8, 36]} />
              <meshStandardMaterial
                color="#fde68a"
                emissive="#fbbf24"
                emissiveIntensity={1.5}
                transparent
                opacity={0.72}
              />
            </mesh>

            {/* Mini 3D Rising Stock Bar Cluster */}
            <group ref={miniBarsRef} position={[0, 1.0, 0]}>
              {[
                { x: -0.34, h: 0.28, color: '#fbbf24', em: '#f59e0b' },
                { x: -0.11, h: 0.42, color: '#4ade80', em: '#10b981' },
                { x: 0.12, h: 0.34, color: '#fcd34d', em: '#f59e0b' },
                { x: 0.35, h: 0.58, color: '#34d399', em: '#10b981' },
              ].map((bar, i) => (
                <mesh key={`sbar-${i}`} position={[bar.x, bar.h / 2 - 0.15, 0]}>
                  <boxGeometry args={[0.14, bar.h, 0.14]} />
                  <meshStandardMaterial
                    color={bar.color}
                    emissive={bar.em}
                    emissiveIntensity={1.45}
                    transparent
                    opacity={0.86}
                  />
                </mesh>
              ))}
              {/* Tiny upward arrow cone above tallest bar */}
              <mesh position={[0.35, 0.54, 0]}>
                <coneGeometry args={[0.095, 0.18, 10]} />
                <meshStandardMaterial
                  color="#fef08a"
                  emissive="#fbbf24"
                  emissiveIntensity={2.0}
                />
              </mesh>
            </group>
          </group>
          <GlowHalo position={[0, 1.75, 0]} color="#fbbf24" size={3.2} opacity={0.48} />
          <LightPool position={[0, 0.08, 0]} color="#fbbf24" radius={2.4} opacity={0.28} />
        </group>

        {/* Rounded tech kiosk pods + glowing floor uplights + mini cyan terminal */}
        <TechPod pos={[4.8, 0, -1.8]} warmAccent="#d29c68" />
        <TechPod pos={[5.4, 0, 1.2]} warmAccent="#9cb0be" />

        {/* Three glowing cyan floor uplight discs framing projector cleanly */}
        {[[1.55, 2.55], [-2.75, 2.85], [2.4, -2.5]].map(([ux, uz], ui) => (
          <group key={`uplight-${ui}`} position={[ux, 0.05, uz]}>
            <mesh>
              <cylinderGeometry args={[0.38, 0.44, 0.08, 16]} />
              <meshStandardMaterial color="#6e7a88" roughness={0.45} metalness={0.5} />
            </mesh>
            <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.26, 16]} />
              <meshStandardMaterial color="#bef7ff" emissive="#22d3ee" emissiveIntensity={2.2} />
            </mesh>
          </group>
        ))}

        {/* Mini live chart terminal kiosk (clear of Orbi Trade sign, ribs & rover dock) */}
        <group position={[-3.65, 0, 1.35]} rotation={[0, 0.65, 0]}>
          <ContactShadowDecal position={[0, 0.03, 0]} radius={0.75} opacity={0.34} />
          <RoundedBox args={[0.68, 0.9, 0.42]} radius={0.08} smoothness={3} position={[0, 0.45, 0]} castShadow>
            <meshStandardMaterial color="#8d99a6" map={metalTex.map} roughness={0.45} metalness={0.42} />
          </RoundedBox>
          <group position={[0, 0.65, 0.22]} rotation={[-0.25, 0, 0]}>
            {/* Glowing cyan bezel frame */}
            <RoundedBox args={[0.52, 0.38, 0.032]} radius={0.01} smoothness={2}>
              <meshStandardMaterial color="#7ff4ff" emissive="#22d3ee" emissiveIntensity={1.45} />
            </RoundedBox>
            {/* Dark navy-slate screen backing */}
            <mesh position={[0, 0, 0.008]}>
              <boxGeometry args={[0.46, 0.32, 0.024]} />
              <meshStandardMaterial color="#0c1628" roughness={0.28} metalness={0.2} />
            </mesh>
            {/* 4 miniature glowing 3D candlestick bars on screen */}
            {MINI_TERMINAL_BARS.map((mb, i) => (
              <mesh key={`mb-${i}`} position={[mb.x, mb.y, 0.024]}>
                <boxGeometry args={[0.048, mb.h, 0.018]} />
                <meshStandardMaterial
                  color={mb.bull ? '#4ade80' : '#fb7185'}
                  emissive={mb.bull ? '#10b981' : '#f43f5e'}
                  emissiveIntensity={1.7}
                />
              </mesh>
            ))}
          </group>
        </group>
      </ZoneInteractable>
    </group>
  );
}
