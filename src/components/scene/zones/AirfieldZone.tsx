import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { ZONE_BY_ID } from '../../../data/portfolioData';
import { getTerrainHeight } from '../../../utils/terrain';
import {
  getAirplaneBodyTextures,
  getBrushedMetalTextures,
  getCorrugatedRoofTextures,
  getGlowSpriteTexture,
  getPlasterTextures,
  getSlateTextures,
  getStoneBrickTextures,
  getWindsockTextures,
  getWoodPlankTextures,
} from '../../../utils/proceduralTextures';
import { ContactShadowDecal, GlowHalo } from '../GlowHalo';
import { ZoneInteractable } from './ZoneInteractable';

function StylizedAirplane({ pos }: { pos: [number, number, number] }) {
  const airframeRef = useRef<THREE.Group | null>(null);
  const propLRef = useRef<THREE.Mesh | null>(null);
  const propRRef = useRef<THREE.Mesh | null>(null);
  const portNavMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const stbdNavMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const portHaloRef = useRef<THREE.Sprite | null>(null);
  const stbdHaloRef = useRef<THREE.Sprite | null>(null);
  const bodyTex = useMemo(() => getAirplaneBodyTextures(), []);
  const metalTex = useMemo(() => getBrushedMetalTextures(), []);
  const clayTex = useMemo(() => getPlasterTextures(), []);
  const glowTex = useMemo(() => getGlowSpriteTexture(), []);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (propLRef.current) propLRef.current.rotation.z += delta * 22;
    if (propRRef.current) propRRef.current.rotation.z -= delta * 22;
    if (airframeRef.current) {
      airframeRef.current.position.y = Math.sin(t * 26) * 0.008;
      airframeRef.current.rotation.z = Math.sin(t * 19) * 0.005;
    }
    const strobe = Math.exp(-Math.pow(((t + 0.8) % 2.6 - 0.2) / 0.07, 2));
    if (portNavMatRef.current) portNavMatRef.current.emissiveIntensity = 1.35 + strobe * 2.4;
    if (stbdNavMatRef.current) stbdNavMatRef.current.emissiveIntensity = 1.35 + strobe * 2.4;
    if (portHaloRef.current) {
      portHaloRef.current.scale.setScalar(0.58 + strobe * 0.65);
      portHaloRef.current.material.opacity = 0.34 + strobe * 0.48;
    }
    if (stbdHaloRef.current) {
      stbdHaloRef.current.scale.setScalar(0.58 + strobe * 0.65);
      stbdHaloRef.current.material.opacity = 0.34 + strobe * 0.48;
    }
  });

  return (
    <group position={pos} rotation={[0, 0.72, 0]}>
      <ContactShadowDecal position={[0, 0.05, 0.05]} radiusX={2.15} radiusZ={1.55} opacity={0.36} />
      <group ref={airframeRef}>
      {/* Gloss-lacquered die-cast miniature fuselage with panel lines, rivets & red trim stripe */}
      <mesh position={[0, 0.68, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[0.88, 1.38, 0.78]} castShadow>
        <sphereGeometry args={[0.72, 24, 18]} />
        <meshPhysicalMaterial
          color="#f7f3ee"
          map={bodyTex.map}
          normalMap={bodyTex.normalMap}
          normalScale={new THREE.Vector2(0.55, 0.55)}
          roughnessMap={bodyTex.roughnessMap}
          roughness={0.34}
          clearcoat={0.52}
          clearcoatRoughness={0.22}
          envMapIntensity={1.1}
        />
      </mesh>
      {/* Cute rounded cabin side windows (glossy tinted glass) */}
      {[-0.22, 0.04, 0.3].map((wz, idx) => (
        <group key={idx}>
          <mesh position={[-0.61, 0.76, wz]} rotation={[0, -Math.PI / 2, 0]}>
            <circleGeometry args={[0.095, 14]} />
            <meshPhysicalMaterial
              color="#628ab0"
              roughness={0.06}
              metalness={0.2}
              clearcoat={1}
              clearcoatRoughness={0.05}
              ior={1.52}
              envMapIntensity={1.5}
            />
          </mesh>
          <mesh position={[0.61, 0.76, wz]} rotation={[0, Math.PI / 2, 0]}>
            <circleGeometry args={[0.095, 14]} />
            <meshPhysicalMaterial
              color="#628ab0"
              roughness={0.06}
              metalness={0.2}
              clearcoat={1}
              clearcoatRoughness={0.05}
              ior={1.52}
              envMapIntensity={1.5}
            />
          </mesh>
        </group>
      ))}
      {/* Cute red nose cone */}
      <mesh position={[0, 0.64, 0.98]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <coneGeometry args={[0.24, 0.42, 16]} />
        <meshStandardMaterial
          color="#d8423f"
          map={clayTex.map}
          bumpMap={clayTex.bumpMap}
          bumpScale={0.04}
          roughness={0.38}
        />
      </mesh>
      {/* Cockpit windshield (glossy tinted glass) */}
      <mesh position={[0, 0.95, 0.42]} scale={[0.88, 0.56, 0.68]}>
        <sphereGeometry args={[0.42, 16, 12]} />
        <meshPhysicalMaterial
          color="#628ab0"
          roughness={0.06}
          metalness={0.2}
          clearcoat={1}
          clearcoatRoughness={0.05}
          ior={1.52}
          envMapIntensity={1.5}
        />
      </mesh>
      {/* Main wings with gloss-lacquered finish */}
      <RoundedBox args={[3.45, 0.14, 0.78]} radius={0.05} smoothness={3} position={[0, 0.62, 0.08]} castShadow>
        <meshPhysicalMaterial
          color="#f7f3ee"
          map={bodyTex.map}
          normalMap={bodyTex.normalMap}
          normalScale={new THREE.Vector2(0.45, 0.45)}
          roughnessMap={bodyTex.roughnessMap}
          roughness={0.34}
          clearcoat={0.52}
          clearcoatRoughness={0.22}
          envMapIntensity={1.1}
        />
      </RoundedBox>
      {/* Red wingtips */}
      <RoundedBox args={[0.38, 0.15, 0.8]} radius={0.05} smoothness={3} position={[-1.62, 0.63, 0.08]}>
        <meshStandardMaterial color="#d8423f" map={clayTex.map} bumpMap={clayTex.bumpMap} bumpScale={0.04} roughness={0.4} />
      </RoundedBox>
      <RoundedBox args={[0.38, 0.15, 0.8]} radius={0.05} smoothness={3} position={[1.62, 0.63, 0.08]}>
        <meshStandardMaterial color="#d8423f" map={clayTex.map} bumpMap={clayTex.bumpMap} bumpScale={0.04} roughness={0.4} />
      </RoundedBox>
      {/* Port (red) & Starboard (green) wingtip navigation strobe lights */}
      <mesh position={[-1.82, 0.63, 0.08]}>
        <sphereGeometry args={[0.055, 10, 10]} />
        <meshStandardMaterial
          ref={portNavMatRef}
          color="#ff8080"
          emissive="#ff4d4d"
          emissiveIntensity={1.5}
        />
      </mesh>
      <sprite ref={portHaloRef} position={[-1.82, 0.63, 0.08]} scale={[0.6, 0.6, 1]} raycast={() => null}>
        <spriteMaterial
          map={glowTex}
          color="#ff4d4d"
          transparent
          opacity={0.36}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
      <mesh position={[1.82, 0.63, 0.08]}>
        <sphereGeometry args={[0.055, 10, 10]} />
        <meshStandardMaterial
          ref={stbdNavMatRef}
          color="#86efac"
          emissive="#34d399"
          emissiveIntensity={1.5}
        />
      </mesh>
      <sprite ref={stbdHaloRef} position={[1.82, 0.63, 0.08]} scale={[0.6, 0.6, 1]} raycast={() => null}>
        <spriteMaterial
          map={glowTex}
          color="#34d399"
          transparent
          opacity={0.36}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
      {/* Tail fin & stabilizers */}
      <RoundedBox args={[0.14, 0.92, 0.58]} radius={0.035} smoothness={3} position={[0, 1.15, -0.88]} castShadow>
        <meshStandardMaterial color="#d8423f" map={clayTex.map} bumpMap={clayTex.bumpMap} bumpScale={0.04} roughness={0.4} />
      </RoundedBox>
      <RoundedBox args={[1.28, 0.1, 0.36]} radius={0.035} smoothness={3} position={[0, 0.78, -0.92]} castShadow>
        <meshStandardMaterial color="#d8423f" map={clayTex.map} bumpMap={clayTex.bumpMap} bumpScale={0.04} roughness={0.4} />
      </RoundedBox>
      {/* Twin props with brushed metal nacelles */}
      <group position={[-0.95, 0.58, 0.52]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.16, 0.16, 0.38, 12]} />
          <meshStandardMaterial
            color="#c8cdd6"
            map={metalTex.map}
            normalMap={metalTex.normalMap}
            normalScale={new THREE.Vector2(0.6, 0.6)}
            roughnessMap={metalTex.roughnessMap}
            roughness={0.24}
            metalness={0.82}
            envMapIntensity={1.3}
          />
        </mesh>
        <mesh ref={propLRef} position={[0, 0, 0.22]}>
          <boxGeometry args={[0.65, 0.08, 0.04]} />
          <meshStandardMaterial color="#4a4e57" />
        </mesh>
      </group>
      <group position={[0.95, 0.58, 0.52]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.16, 0.16, 0.38, 12]} />
          <meshStandardMaterial
            color="#c8cdd6"
            map={metalTex.map}
            normalMap={metalTex.normalMap}
            normalScale={new THREE.Vector2(0.6, 0.6)}
            roughnessMap={metalTex.roughnessMap}
            roughness={0.24}
            metalness={0.82}
            envMapIntensity={1.3}
          />
        </mesh>
        <mesh ref={propRRef} position={[0, 0, 0.22]}>
          <boxGeometry args={[0.65, 0.08, 0.04]} />
          <meshStandardMaterial color="#4a4e57" />
        </mesh>
      </group>
      {/* Landing wheels */}
      <mesh position={[-0.52, 0.22, 0.16]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.18, 0.18, 0.14, 14]} />
        <meshStandardMaterial color="#2f323b" roughness={0.9} />
      </mesh>
      <mesh position={[0.52, 0.22, 0.16]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.18, 0.18, 0.14, 14]} />
        <meshStandardMaterial color="#2f323b" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.2, 0.72]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.14, 0.14, 0.12, 12]} />
        <meshStandardMaterial color="#2f323b" roughness={0.9} />
      </mesh>
      </group>
    </group>
  );
}

export function AirfieldZone() {
  const [x, , z] = ZONE_BY_ID.pilot.position;
  const y = getTerrainHeight(x, z);
  const slateTex = useMemo(() => getSlateTextures(), []);
  const plasterTex = useMemo(() => getPlasterTextures(), []);
  const roofTex = useMemo(() => getCorrugatedRoofTextures(), []);
  const metalTex = useMemo(() => getBrushedMetalTextures(), []);
  const woodTex = useMemo(() => getWoodPlankTextures(), []);
  const stoneTex = useMemo(() => getStoneBrickTextures(), []);
  const windsockTex = useMemo(() => getWindsockTextures(), []);
  const glowTex = useMemo(() => getGlowSpriteTexture(), []);
  const pilotLogoTex = useMemo(() => {
    const loader = new THREE.TextureLoader();
    const tex = loader.load(`${import.meta.env.BASE_URL}images/14daypilot-logo-white.png`);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    return tex;
  }, []);
  const radarRef = useRef<THREE.Mesh | null>(null);
  const sockRef = useRef<THREE.Group | null>(null);
  const towerBeaconMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const towerBeaconHaloRef = useRef<THREE.Sprite | null>(null);

  useEffect(() => {
    return () => {
      pilotLogoTex.dispose();
    };
  }, [pilotLogoTex]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (radarRef.current) radarRef.current.rotation.y += delta * 0.9;
    if (sockRef.current) {
      sockRef.current.rotation.y = 0.4 + Math.sin(t * 1.8) * 0.18;
    }
    const cyc = t % 2.2;
    const pulse =
      Math.exp(-Math.pow((cyc - 0.25) / 0.11, 2)) +
      0.65 * Math.exp(-Math.pow((cyc - 0.62) / 0.13, 2));
    if (towerBeaconMatRef.current) {
      towerBeaconMatRef.current.emissiveIntensity = 0.45 + pulse * 2.75;
    }
    if (towerBeaconHaloRef.current) {
      towerBeaconHaloRef.current.scale.setScalar(0.75 + pulse * 1.05);
      towerBeaconHaloRef.current.material.opacity = 0.12 + pulse * 0.58;
    }
  });

  return (
    <group position={[x, y, z]}>
      <ZoneInteractable zoneId="pilot" radius={6.8} labelY={5.8}>
        {/* Main dark slate runway */}
        <group position={[0, 0.08, 1.4]} rotation={[0, -0.32, 0]}>
          <RoundedBox args={[10.8, 0.14, 2.7]} radius={0.04} smoothness={2} receiveShadow>
            <meshStandardMaterial
              color="#4b5059"
              map={slateTex.map}
              bumpMap={slateTex.bumpMap}
              bumpScale={0.1}
              roughnessMap={slateTex.roughnessMap}
              roughness={0.85}
            />
          </RoundedBox>
          {/* Apron extension toward golden trail */}
          <RoundedBox args={[4.4, 0.14, 2.4]} radius={0.04} smoothness={2} position={[1.4, 0, 2.15]} receiveShadow>
            <meshStandardMaterial
              color="#4b5059"
              map={slateTex.map}
              bumpMap={slateTex.bumpMap}
              bumpScale={0.1}
              roughnessMap={slateTex.roughnessMap}
              roughness={0.85}
            />
          </RoundedBox>
          {/* Threshold white stripes */}
          {[-0.9, -0.45, 0, 0.45, 0.9].map((offset, idx) => (
            <group key={idx}>
              <mesh position={[-4.6, 0.085, offset]}>
                <boxGeometry args={[0.92, 0.02, 0.2]} />
                <meshStandardMaterial color="#ebe7e0" roughness={0.7} />
              </mesh>
              <mesh position={[4.6, 0.085, offset]}>
                <boxGeometry args={[0.92, 0.02, 0.2]} />
                <meshStandardMaterial color="#ebe7e0" roughness={0.7} />
              </mesh>
            </group>
          ))}
          {/* Centerline dashes */}
          {[-2.4, -0.8, 0.8, 2.4].map((cx, idx) => (
            <mesh key={idx} position={[cx, 0.085, 0]}>
              <boxGeometry args={[0.95, 0.02, 0.14]} />
              <meshStandardMaterial color="#ebe7e0" roughness={0.7} />
            </mesh>
          ))}
          {/* Glowing amber runway edge lights */}
          {[-4.2, -2.1, 0, 2.1, 4.2].map((lx, idx) => (
            <group key={idx}>
              <mesh position={[lx, 0.15, -1.25]}>
                <sphereGeometry args={[0.1, 10, 10]} />
                <meshStandardMaterial color="#fff3b8" emissive="#fbbf24" emissiveIntensity={2.0} />
              </mesh>
              <GlowHalo position={[lx, 0.22, -1.25]} color="#ffd166" size={1.05} opacity={0.48} />
              <mesh position={[lx, 0.15, 1.25]}>
                <sphereGeometry args={[0.1, 10, 10]} />
                <meshStandardMaterial color="#fff3b8" emissive="#fbbf24" emissiveIntensity={2.0} />
              </mesh>
              <GlowHalo position={[lx, 0.22, 1.25]} color="#ffd166" size={1.05} opacity={0.48} />
            </group>
          ))}

          {/* Cute white-and-red stylized toy airplane */}
          <StylizedAirplane pos={[1.55, 0.08, 1.2]} />

          {/* Striped woven windsock */}
          <group position={[3.3, 0.08, -1.8]}>
            <mesh position={[0, 1.0, 0]} castShadow>
              <cylinderGeometry args={[0.04, 0.05, 2.0, 8]} />
              <meshStandardMaterial color="#8c919b" map={metalTex.map} metalness={0.45} roughness={0.45} />
            </mesh>
            <group ref={sockRef} position={[0, 1.9, 0]}>
              <mesh position={[0.42, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                <coneGeometry args={[0.19, 0.9, 14]} />
                <meshStandardMaterial map={windsockTex} roughness={0.78} />
              </mesh>
            </group>
          </group>
        </group>

        {/* Blue-roofed curved hangar with corrugated roof & clay walls + wooden crates */}
        <group position={[-3.3, 0, -1.4]} rotation={[0, -0.32, 0]}>
          <ContactShadowDecal position={[0, 0.03, 0]} radiusX={2.45} radiusZ={1.95} opacity={0.36} />
          <ContactShadowDecal position={[-2.12, 0.03, 0.24]} radius={0.95} opacity={0.32} />
          <RoundedBox args={[3.4, 1.9, 2.6]} radius={0.14} smoothness={3} position={[0, 0.95, 0]} castShadow receiveShadow>
            <meshStandardMaterial
              color="#d48c6a"
              map={plasterTex.map}
              bumpMap={plasterTex.bumpMap}
              bumpScale={0.14}
              roughnessMap={plasterTex.roughnessMap}
              roughness={0.8}
            />
          </RoundedBox>
          {/* Warm lit hangar interior */}
          <mesh position={[0, 0.85, 1.31]}>
            <boxGeometry args={[2.15, 1.48, 0.08]} />
            <meshStandardMaterial color="#ffe9b0" emissive="#fbbf24" emissiveIntensity={1.15} />
          </mesh>
          {/* Illuminated 14DAYPILOT aviation hangar fascia signboard */}
          <group>
            {/* Mounting brackets connecting sign cleanly to hangar front wall */}
            {[-0.95, 0.95].map((bx, idx) => (
              <mesh key={`bracket-${idx}`} position={[bx, 2.08, 1.34]} castShadow>
                <boxGeometry args={[0.12, 0.22, 0.22]} />
                <meshStandardMaterial color="#3c4654" roughness={0.5} metalness={0.5} />
              </mesh>
            ))}
            {/* Brushed-metal slim border frame */}
            <RoundedBox args={[3.0, 0.76, 0.08]} radius={0.028} smoothness={2} position={[0, 2.08, 1.42]} castShadow receiveShadow>
              <meshStandardMaterial
                color="#9aa7b8"
                map={metalTex.map}
                roughness={0.42}
                metalness={0.48}
              />
            </RoundedBox>
            {/* Dark-navy high-contrast signboard backing */}
            <RoundedBox args={[2.92, 0.68, 0.1]} radius={0.028} smoothness={2} position={[0, 2.08, 1.44]}>
              <meshStandardMaterial color="#162136" roughness={0.48} metalness={0.28} />
            </RoundedBox>
            {/* Crisp white & color 14DAYPILOT logo decal plane */}
            <mesh position={[0, 2.08, 1.498]}>
              <planeGeometry args={[2.66, 0.52]} />
              <meshStandardMaterial
                map={pilotLogoTex}
                emissive="#ffffff"
                emissiveMap={pilotLogoTex}
                emissiveIntensity={0.42}
                transparent
                alphaTest={0.04}
                roughness={0.35}
                metalness={0.05}
              />
            </mesh>
          </group>
          {/* Curved blue corrugated metal roof (bulge +Y, axis front-to-back along Z) */}
          <group position={[0, 1.88, 0]} scale={[1.12, 0.58, 1.0]}>
            <group rotation={[0, Math.PI / 2, 0]}>
              <mesh rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
                <cylinderGeometry args={[1.65, 1.65, 2.86, 28, 1, false, 0, Math.PI]} />
                <meshStandardMaterial
                  color="#5b88ad"
                  map={roofTex.map}
                  normalMap={roofTex.normalMap}
                  normalScale={new THREE.Vector2(0.85, 0.85)}
                  roughnessMap={roofTex.roughnessMap}
                  roughness={0.32}
                  metalness={0.58}
                  envMapIntensity={1.15}
                  side={THREE.DoubleSide}
                />
              </mesh>
            </group>
          </group>
          {/* Interior miniature workbench & red tool chest peeking through doorway */}
          <RoundedBox args={[0.92, 0.56, 0.42]} radius={0.05} smoothness={2} position={[0.45, 0.35, 0.75]} castShadow>
            <meshStandardMaterial color="#d8423f" roughness={0.5} metalness={0.2} />
          </RoundedBox>
          <RoundedBox args={[0.85, 0.5, 0.4]} radius={0.05} smoothness={2} position={[-0.55, 0.32, 0.72]} castShadow>
            <meshStandardMaterial color="#a87a52" map={woodTex.map} roughness={0.8} />
          </RoundedBox>
          {/* Small stack of textured wooden cargo crates */}
          <RoundedBox args={[0.56, 0.56, 0.56]} radius={0.06} smoothness={3} position={[-2.12, 0.28, 0.55]} castShadow receiveShadow>
            <meshStandardMaterial color="#c49464" map={woodTex.map} bumpMap={woodTex.bumpMap} bumpScale={0.12} roughness={0.82} />
          </RoundedBox>
          <RoundedBox args={[0.56, 0.56, 0.56]} radius={0.06} smoothness={3} position={[-2.12, 0.28, -0.08]} rotation={[0, 0.14, 0]} castShadow receiveShadow>
            <meshStandardMaterial color="#b88858" map={woodTex.map} bumpMap={woodTex.bumpMap} bumpScale={0.12} roughness={0.82} />
          </RoundedBox>
          <RoundedBox args={[0.52, 0.52, 0.52]} radius={0.06} smoothness={3} position={[-2.08, 0.82, 0.24]} rotation={[0, -0.18, 0]} castShadow receiveShadow>
            <meshStandardMaterial color="#cfa06e" map={woodTex.map} bumpMap={woodTex.bumpMap} bumpScale={0.12} roughness={0.82} />
          </RoundedBox>
        </group>

        {/* Miniature control tower with stone plinth, clay shaft & brushed metal cap */}
        <group position={[-0.8, 0, -2.9]}>
          <ContactShadowDecal position={[0, 0.03, 0]} radius={1.45} opacity={0.36} />
          <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.92, 1.0, 0.7, 18]} />
            <meshStandardMaterial color="#c9bfb4" map={stoneTex.map} bumpMap={stoneTex.bumpMap} bumpScale={0.14} roughness={0.84} />
          </mesh>
          <mesh position={[0, 1.75, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.68, 0.92, 3.5, 18]} />
            <meshStandardMaterial
              color="#d69a7c"
              map={plasterTex.map}
              bumpMap={plasterTex.bumpMap}
              bumpScale={0.14}
              roughnessMap={plasterTex.roughnessMap}
              roughness={0.82}
            />
          </mesh>
          {/* Glowing glass observation deck */}
          <mesh position={[0, 3.85, 0]} castShadow>
            <cylinderGeometry args={[1.18, 0.78, 0.95, 18]} />
            <meshStandardMaterial
              color="#ffe8a8"
              emissive="#ffba42"
              emissiveIntensity={1.25}
              roughness={0.28}
            />
          </mesh>
          {/* Subtle vertical window mullions */}
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const a = (i / 6) * Math.PI * 2;
            return (
              <mesh key={i} position={[Math.cos(a) * 0.98, 3.85, Math.sin(a) * 0.98]}>
                <boxGeometry args={[0.06, 0.98, 0.06]} />
                <meshStandardMaterial color="#585f6b" roughness={0.5} />
              </mesh>
            );
          })}
          {/* Brushed metal tower roof cap */}
          <mesh position={[0, 4.42, 0]} castShadow>
            <cylinderGeometry args={[1.28, 1.28, 0.24, 18]} />
            <meshStandardMaterial
              color="#c9cfd6"
              map={metalTex.map}
              bumpMap={metalTex.bumpMap}
              bumpScale={0.08}
              roughnessMap={metalTex.roughnessMap}
              roughness={0.46}
              metalness={0.32}
            />
          </mesh>
          {/* Spinning radar dish */}
          <mesh ref={radarRef} position={[0.42, 4.85, 0.1]} rotation={[0.4, 0, 0]}>
            <sphereGeometry args={[0.32, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.45]} />
            <meshStandardMaterial color="#d8dde3" map={metalTex.map} roughness={0.42} metalness={0.35} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[-0.35, 5.0, -0.15]}>
            <cylinderGeometry args={[0.03, 0.04, 1.0, 8]} />
            <meshStandardMaterial color="#7d8490" />
          </mesh>
          <mesh position={[-0.35, 5.52, -0.15]}>
            <sphereGeometry args={[0.09, 10, 10]} />
            <meshStandardMaterial
              ref={towerBeaconMatRef}
              color="#f87171"
              emissive="#ef4444"
              emissiveIntensity={1.8}
            />
          </mesh>
          <GlowHalo position={[0, 3.9, 0]} color="#ffd276" size={3.4} opacity={0.38} />
          <sprite
            ref={towerBeaconHaloRef}
            position={[-0.35, 5.52, -0.15]}
            scale={[1.2, 1.2, 1]}
            raycast={() => null}
          >
            <spriteMaterial
              map={glowTex}
              color="#f87171"
              transparent
              opacity={0.45}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </sprite>
          <pointLight position={[0, 3.9, 0]} color="#ffd580" intensity={4.5} distance={12} decay={2} />
        </group>

        {/* Micro-props: perimeter fence, wooden bench & geometric yellow taxiway signal */}
        <group position={[2.2, 0, -2.5]} rotation={[0, -0.32, 0]}>
          {[-2.2, -1.1, 0, 1.1, 2.2].map((fx, idx) => (
            <mesh key={idx} position={[fx, 0.52, 0]} castShadow>
              <cylinderGeometry args={[0.04, 0.045, 1.05, 6]} />
              <meshStandardMaterial color="#8c96a4" metalness={0.45} roughness={0.45} />
            </mesh>
          ))}
          <mesh position={[0, 0.85, 0]}>
            <boxGeometry args={[4.5, 0.04, 0.04]} />
            <meshStandardMaterial color="#a6b0be" metalness={0.45} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.48, 0]}>
            <boxGeometry args={[4.5, 0.04, 0.04]} />
            <meshStandardMaterial color="#a6b0be" metalness={0.45} roughness={0.4} />
          </mesh>
          {/* Cute wooden bench */}
          <RoundedBox args={[1.15, 0.1, 0.42]} radius={0.035} smoothness={2} position={[-0.4, 0.24, 0.55]} castShadow>
            <meshStandardMaterial color="#b88454" map={woodTex.map} roughness={0.82} />
          </RoundedBox>
          <mesh position={[-0.85, 0.12, 0.55]} castShadow>
            <boxGeometry args={[0.1, 0.24, 0.36]} />
            <meshStandardMaterial color="#6a5442" roughness={0.85} />
          </mesh>
          <mesh position={[0.05, 0.12, 0.55]} castShadow>
            <boxGeometry args={[0.1, 0.24, 0.36]} />
            <meshStandardMaterial color="#6a5442" roughness={0.85} />
          </mesh>
        </group>

        {/* Yellow geometric taxiway signal marker (strictly zero text) */}
        <group position={[4.5, 0.08, 1.4]} rotation={[0, -0.45, 0]}>
          <RoundedBox args={[0.72, 0.48, 0.16]} radius={0.05} smoothness={3} position={[0, 0.36, 0]} castShadow>
            <meshStandardMaterial color="#e5b33d" roughness={0.5} />
          </RoundedBox>
          <mesh position={[-0.22, 0.1, 0]}>
            <cylinderGeometry args={[0.03, 0.03, 0.24, 6]} />
            <meshStandardMaterial color="#585e68" />
          </mesh>
          <mesh position={[0.22, 0.1, 0]}>
            <cylinderGeometry args={[0.03, 0.03, 0.24, 6]} />
            <meshStandardMaterial color="#585e68" />
          </mesh>
        </group>
      </ZoneInteractable>
    </group>
  );
}
