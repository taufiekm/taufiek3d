import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ZONE_BY_ID } from '../../../data/portfolioData';
import { getTerrainHeight } from '../../../utils/terrain';
import {
  getPlasterTextures,
  getStoneBrickTextures,
  getWaterRippleTextures,
} from '../../../utils/proceduralTextures';
import { GlowHalo, LightPool } from '../GlowHalo';
import { ZoneInteractable } from './ZoneInteractable';

function PottedPlant({ pos, scale = 1 }: { pos: [number, number, number]; scale?: number }) {
  const plasterTex = useMemo(() => getPlasterTextures(), []);
  return (
    <group position={pos} scale={scale}>
      <mesh position={[0, 0.22, 0]} castShadow>
        <cylinderGeometry args={[0.26, 0.2, 0.44, 12]} />
        <meshStandardMaterial color="#c97d63" map={plasterTex.map} bumpMap={plasterTex.bumpMap} bumpScale={0.09} roughness={0.82} />
      </mesh>
      <mesh position={[0, 0.56, 0]} castShadow>
        <dodecahedronGeometry args={[0.28, 1]} />
        <meshStandardMaterial color="#5ea18c" bumpMap={plasterTex.bumpMap} bumpScale={0.06} roughness={0.78} />
      </mesh>
    </group>
  );
}

function DomeUnit({
  pos,
  radius,
  height,
  doorAngle = 0,
  tealBand = false,
  doorColor = '#709ab3',
}: {
  pos: [number, number, number];
  radius: number;
  height: number;
  doorAngle?: number;
  tealBand?: boolean;
  doorColor?: string;
}) {
  const plasterTex = useMemo(() => getPlasterTextures(), []);
  const stoneTex = useMemo(() => getStoneBrickTextures(), []);
  return (
    <group position={pos} rotation={[0, doorAngle, 0]}>
      {/* Smooth cream/white dome body with soft hand-sculpted plaster */}
      <mesh position={[0, height * 0.5, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[radius, radius * 1.04, height, 28]} />
        <meshStandardMaterial
          color="#ebe5dc"
          map={plasterTex.map}
          normalMap={plasterTex.normalMap}
          normalScale={new THREE.Vector2(0.45, 0.45)}
          roughnessMap={plasterTex.roughnessMap}
          roughness={0.68}
        />
      </mesh>
      <mesh position={[0, height, 0]} scale={[1, 0.72, 1]} castShadow receiveShadow>
        <sphereGeometry args={[radius, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
        <meshStandardMaterial
          color="#f2ece3"
          map={plasterTex.map}
          bumpMap={plasterTex.bumpMap}
          bumpScale={0.1}
          roughnessMap={plasterTex.roughnessMap}
          roughness={0.64}
        />
      </mesh>

      {/* Optional sky-blue accent rim */}
      {tealBand && (
        <mesh position={[0, height + 0.04, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[radius * 0.99, 0.12, 12, 32]} />
          <meshStandardMaterial color="#91c2d6" roughness={0.45} />
        </mesh>
      )}

      {/* Smooth sky-blue glossy curved skylight glass */}
      <mesh position={[0, height + radius * 0.68, 0]} scale={[1, 0.36, 1]}>
        <sphereGeometry args={[radius * 0.42, 20, 12]} />
        <meshPhysicalMaterial
          color="#b3dce8"
          roughness={0.07}
          metalness={0.08}
          clearcoat={1}
          clearcoatRoughness={0.05}
          ior={1.5}
          reflectivity={0.95}
          envMapIntensity={1.55}
        />
      </mesh>

      {/* Warm glowing arched doorway with carved stone frame */}
      <group position={[0, 0, radius * 0.94]}>
        <mesh position={[0, 0.95, 0.05]} castShadow>
          <cylinderGeometry args={[0.68, 0.68, 0.25, 16]} />
          <meshStandardMaterial color="#dcd4c9" map={stoneTex.map} bumpMap={stoneTex.bumpMap} bumpScale={0.1} roughness={0.72} />
        </mesh>
        <mesh position={[0, 0.85, 0.16]}>
          <boxGeometry args={[0.88, 1.32, 0.08]} />
          <meshStandardMaterial
            color={doorColor}
            emissive="#ffca6b"
            emissiveIntensity={doorColor === '#ffe6b0' ? 1.55 : 0.15}
            roughness={0.55}
          />
        </mesh>
        {doorColor === '#ffe6b0' && (
          <GlowHalo position={[0, 0.9, 0.42]} color="#ffd276" size={2.2} opacity={0.42} />
        )}
        {/* Step */}
        <mesh position={[0, 0.12, 0.45]} receiveShadow castShadow>
          <boxGeometry args={[1.38, 0.24, 0.7]} />
          <meshStandardMaterial color="#dad2c8" map={stoneTex.map} bumpMap={stoneTex.bumpMap} bumpScale={0.09} roughness={0.82} />
        </mesh>
      </group>

      {/* Side warm glowing windows */}
      {[-0.9, 0.9].map((dir, idx) => (
        <mesh
          key={idx}
          position={[Math.sin(dir) * radius * 0.99, height * 0.56, Math.cos(dir) * radius * 0.99]}
          rotation={[0, dir, 0]}
        >
          <circleGeometry args={[0.38, 18]} />
          <meshStandardMaterial color="#fff1c8" emissive="#ffc45c" emissiveIntensity={1.6} />
        </mesh>
      ))}
    </group>
  );
}

export function BookingPavilionZone() {
  const [x, , z] = ZONE_BY_ID.booking.position;
  const y = getTerrainHeight(x, z);
  const plasterTex = useMemo(() => getPlasterTextures(), []);
  const stoneTex = useMemo(() => getStoneBrickTextures(), []);
  const waterTex = useMemo(() => getWaterRippleTextures(), []);
  const bookaLogoTex = useMemo(() => {
    const loader = new THREE.TextureLoader();
    const tex = loader.load(`${import.meta.env.BASE_URL}images/booka-logo.png`);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    return tex;
  }, []);

  useEffect(() => {
    return () => {
      bookaLogoTex.dispose();
    };
  }, [bookaLogoTex]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    waterTex.normalMap.offset.x = (waterTex.normalMap.offset.x + delta * 0.04) % 1;
    waterTex.normalMap.offset.y = (waterTex.normalMap.offset.y + delta * 0.025) % 1;
  });

  return (
    <group position={[x, y, z]}>
      <ZoneInteractable zoneId="booking" radius={6.4} labelY={4.9}>
        {/* Central large dome */}
        <DomeUnit
          pos={[0.4, 0, -1.6]}
          radius={2.35}
          height={1.6}
          doorAngle={-0.3}
          tealBand
          doorColor="#ffe6b0"
        />
        {/* Booka clinic fascia signboard centered above central dome doorway */}
        <group position={[0.4, 0, -1.6]} rotation={[0, -0.3, 0]}>
          <group position={[0, 1.94, 2.38]} rotation={[-0.12, 0, 0]}>
            {[-0.82, 0.82].map((bx, idx) => (
              <mesh key={`booka-standoff-${idx}`} position={[bx, 0, -0.14]} castShadow>
                <boxGeometry args={[0.1, 0.16, 0.24]} />
                <meshStandardMaterial color="#b4c6d1" roughness={0.48} metalness={0.3} />
              </mesh>
            ))}
            {/* Soft sky-blue trim border matching dome tealBand */}
            <mesh castShadow receiveShadow>
              <boxGeometry args={[2.52, 0.72, 0.08]} />
              <meshStandardMaterial color="#91c2d6" roughness={0.45} />
            </mesh>
            {/* Clean warm-white clinic signboard backing */}
            <mesh position={[0, 0, 0.02]}>
              <boxGeometry args={[2.42, 0.62, 0.07]} />
              <meshStandardMaterial
                color="#faf8f5"
                emissive="#fffbf5"
                emissiveIntensity={0.2}
                roughness={0.42}
              />
            </mesh>
            {/* Booka.id logo decal plane (aspect ratio 3.95:1) */}
            <mesh position={[0, 0, 0.06]}>
              <planeGeometry args={[2.22, 0.56]} />
              <meshStandardMaterial
                map={bookaLogoTex}
                transparent
                alphaTest={0.04}
                roughness={0.35}
              />
            </mesh>
          </group>
        </group>
        {/* Left dome */}
        <DomeUnit
          pos={[-3.3, 0, 0.2]}
          radius={1.85}
          height={1.25}
          doorAngle={0.4}
          doorColor="#739db5"
        />
        {/* Right front dome */}
        <DomeUnit
          pos={[2.8, 0, 2.3]}
          radius={1.75}
          height={1.2}
          doorAngle={-0.95}
          doorColor="#ffe6b0"
        />

        {/* Interconnecting curved cream corridors */}
        <mesh position={[-1.6, 0.9, -1.0]} rotation={[0, 0.45, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.6, 1.8, 1.65]} />
          <meshStandardMaterial color="#e8e1d7" map={plasterTex.map} bumpMap={plasterTex.bumpMap} bumpScale={0.11} roughness={0.68} />
        </mesh>
        <mesh position={[2.0, 0.88, 0.4]} rotation={[0, -0.58, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.65, 1.76, 2.6]} />
          <meshStandardMaterial color="#e8e1d7" map={plasterTex.map} bumpMap={plasterTex.bumpMap} bumpScale={0.11} roughness={0.68} />
        </mesh>

        {/* Serene circular glowing aqua water courtyard */}
        <group position={[-0.2, 0, 1.9]}>
          <mesh position={[0, 0.08, 0]} receiveShadow>
            <cylinderGeometry args={[1.45, 1.55, 0.16, 32]} />
            <meshStandardMaterial color="#dfd6cb" map={stoneTex.map} bumpMap={stoneTex.bumpMap} bumpScale={0.12} roughness={0.82} />
          </mesh>
          <mesh position={[0, 0.17, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[1.15, 32]} />
            <meshPhysicalMaterial
              color="#b8eef5"
              map={waterTex.map}
              normalMap={waterTex.normalMap}
              normalScale={new THREE.Vector2(0.55, 0.55)}
              emissive="#38bdf8"
              emissiveIntensity={0.55}
              roughness={0.05}
              metalness={0.14}
              clearcoat={1}
              clearcoatRoughness={0.04}
              ior={1.33}
              envMapIntensity={1.65}
            />
          </mesh>
        </group>

        {/* Courtyard potted plants & colorful clay blossom planters */}
        <PottedPlant pos={[-2.2, 0, 1.9]} scale={0.95} />
        <PottedPlant pos={[-1.4, 0, 0.3]} scale={0.8} />
        <PottedPlant pos={[0.8, 0, 3.3]} scale={0.95} />
        <PottedPlant pos={[4.3, 0, 2.9]} scale={0.85} />
        <PottedPlant pos={[4.6, 0, 1.6]} scale={0.78} />

        {/* Low curved stone planter beds filled with colorful miniature clay flowers */}
        {[
          { cx: -4.1, cz: 1.75, ang: 0.45, flowers: ['#f59e0b', '#fb7185', '#fef08a'] },
          { cx: 3.6, cz: 3.9, ang: -0.72, flowers: ['#fb7185', '#a78bfa', '#fde047'] },
        ].map((bed, bi) => (
          <group key={`bed-${bi}`} position={[bed.cx, 0, bed.cz]} rotation={[0, bed.ang, 0]}>
            <mesh position={[0, 0.16, 0]} castShadow receiveShadow>
              <boxGeometry args={[2.1, 0.32, 0.62]} />
              <meshStandardMaterial color="#d8cfc6" map={stoneTex.map} normalMap={stoneTex.normalMap} normalScale={new THREE.Vector2(0.6, 0.6)} roughness={0.82} />
            </mesh>
            {bed.flowers.map((col, fi) => (
              <group key={fi} position={[-0.65 + fi * 0.65, 0.36, 0]}>
                <mesh>
                  <dodecahedronGeometry args={[0.18, 1]} />
                  <meshStandardMaterial color="#5ea18c" roughness={0.8} />
                </mesh>
                <mesh position={[0, 0.18, 0]}>
                  <sphereGeometry args={[0.11, 10, 8]} />
                  <meshStandardMaterial color={col} roughness={0.6} />
                </mesh>
              </group>
            ))}
          </group>
        ))}

        {/* Warm miniature courtyard lanterns */}
        {[[-3.0, 2.7], [1.9, 3.6]].map(([lx, lz], li) => (
          <group key={`blantern-${li}`} position={[lx, 0, lz]}>
            <mesh position={[0, 0.55, 0]}>
              <cylinderGeometry args={[0.04, 0.06, 1.1, 8]} />
              <meshStandardMaterial color="#5c606b" roughness={0.5} metalness={0.35} />
            </mesh>
            <mesh position={[0, 1.12, 0]}>
              <sphereGeometry args={[0.13, 12, 10]} />
              <meshStandardMaterial color="#fff3c4" emissive="#fbbf24" emissiveIntensity={2.0} />
            </mesh>
            <GlowHalo position={[0, 1.12, 0]} color="#ffd276" size={1.4} opacity={0.46} />
          </group>
        ))}

        {/* Warm interior courtyard light & aqua pool glow */}
        <LightPool position={[-0.2, 0.19, 1.9]} color="#67e8f9" radius={2.4} opacity={0.34} />
        <GlowHalo position={[-0.2, 0.85, 1.9]} color="#67e8f9" size={2.6} opacity={0.34} />
        <pointLight position={[0.4, 2.4, 0.8]} color="#ffd58c" intensity={4.8} distance={12} decay={2} />
      </ZoneInteractable>
    </group>
  );
}
