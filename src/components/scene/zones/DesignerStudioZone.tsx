import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { ZONE_BY_ID } from '../../../data/portfolioData';
import { getTerrainHeight } from '../../../utils/terrain';
import {
  getBrushedMetalTextures,
  getStoneBrickTextures,
  getWoodPlankTextures,
} from '../../../utils/proceduralTextures';
import { ContactShadowDecal, GlowHalo, GroundingDustSkirt, LightPool } from '../GlowHalo';
import { ZoneInteractable } from './ZoneInteractable';

const STUDIO_NORMAL_050 = new THREE.Vector2(0.5, 0.5);
const STUDIO_NORMAL_055 = new THREE.Vector2(0.55, 0.55);
const STUDIO_NORMAL_060 = new THREE.Vector2(0.6, 0.6);
const STUDIO_NORMAL_070 = new THREE.Vector2(0.7, 0.7);
const STUDIO_NORMAL_075 = new THREE.Vector2(0.75, 0.75);

export function DesignerStudioZone() {
  const [x, , z] = ZONE_BY_ID.studio.position;
  const y = getTerrainHeight(x, z);
  const woodTex = useMemo(() => getWoodPlankTextures(), []);
  const stoneTex = useMemo(() => getStoneBrickTextures(), []);
  const metalTex = useMemo(() => getBrushedMetalTextures(), []);
  const orbRef = useRef<THREE.Mesh | null>(null);

  useFrame((state, delta) => {
    if (orbRef.current) {
      orbRef.current.rotation.y += delta * 0.45;
      orbRef.current.position.y = 1.65 + Math.sin(state.clock.elapsedTime * 2.1) * 0.06;
    }
  });

  return (
    <group position={[x, y, z]}>
      <ZoneInteractable zoneId="studio" radius={5.2} labelY={5.2}>
        <GroundingDustSkirt position={[0, 0.015, 0]} innerRadius={3.65} radius={5.2} opacity={0.85} />
        <ContactShadowDecal position={[0, 0.06, 0]} radius={4.75} opacity={0.36} />
        {/* Raised circular wooden deck with crisp plank normal relief */}
        <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[4.15, 4.35, 0.45, 32]} />
          <meshStandardMaterial
            color="#a6754e"
            map={woodTex.map}
            normalMap={woodTex.normalMap}
            normalScale={STUDIO_NORMAL_075}
            roughness={0.8}
          />
        </mesh>
        {/* Wooden deck railing posts & rope rail */}
        {[0.55, 1.0, 1.45, 1.9, 2.35, 2.8, 3.25, 3.7, 4.15, 4.6, 5.05, 5.5].map((ang, ri) => (
          <mesh key={`post-${ri}`} position={[Math.sin(ang) * 3.92, 0.88, Math.cos(ang) * 3.92]} castShadow>
            <cylinderGeometry args={[0.07, 0.08, 0.72, 8]} />
            <meshStandardMaterial color="#7e5638" roughness={0.82} />
          </mesh>
        ))}
        <mesh position={[0, 1.08, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[3.92, 0.045, 8, 40, Math.PI * 1.78]} />
          <meshStandardMaterial color="#d2b48c" roughness={0.88} />
        </mesh>
        {/* Tiered wooden front stairs */}
        <RoundedBox args={[1.6, 0.25, 1.35]} radius={0.06} smoothness={3} position={[-0.6, 0.12, 4.2]} rotation={[0.35, -0.15, 0]} castShadow receiveShadow>
          <meshStandardMaterial
            color="#b07d56"
            map={woodTex.map}
            normalMap={woodTex.normalMap}
            normalScale={STUDIO_NORMAL_070}
            roughness={0.82}
          />
        </RoundedBox>

        {/* Stone plinth rim of the geodesic dome */}
        <mesh position={[0, 0.85, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[3.3, 3.4, 0.65, 24]} />
          <meshStandardMaterial
            color="#c9bfb4"
            map={stoneTex.map}
            normalMap={stoneTex.normalMap}
            normalScale={STUDIO_NORMAL_075}
            roughness={0.82}
          />
        </mesh>

        {/* Cozy interior miniatures: wooden desk, drafting easel, swivel chair, glowing lamp, bookshelf + scrolls */}
        <group position={[0, 0.75, 0]}>
          {/* Desk */}
          <RoundedBox args={[1.4, 0.12, 0.85]} radius={0.04} smoothness={2} position={[1.15, 0.55, 0.4]} castShadow>
            <meshStandardMaterial color="#b58052" map={woodTex.map} normalMap={woodTex.normalMap} normalScale={STUDIO_NORMAL_055} roughness={0.78} />
          </RoundedBox>
          {/* Cozy swivel chair */}
          <mesh position={[0.9, 0.34, 1.15]} castShadow>
            <cylinderGeometry args={[0.28, 0.24, 0.14, 14]} />
            <meshStandardMaterial color="#c97d63" roughness={0.78} />
          </mesh>
          <RoundedBox args={[0.42, 0.48, 0.1]} radius={0.035} smoothness={2} position={[0.9, 0.62, 1.34]} castShadow>
            <meshStandardMaterial color="#c97d63" roughness={0.78} />
          </RoundedBox>
          {/* Drafting easel with blank warm cream sketch sheet */}
          <group position={[-1.25, 0.58, 0.75]} rotation={[0, 0.65, 0]}>
            <RoundedBox args={[0.78, 0.62, 0.08]} radius={0.025} smoothness={2} rotation={[-0.28, 0, 0]} castShadow>
              <meshStandardMaterial color="#f4ece0" roughness={0.75} />
            </RoundedBox>
          </group>
          {/* Glowing table lamp */}
          <mesh position={[-0.9, 1.15, -0.5]}>
            <sphereGeometry args={[0.24, 14, 14]} />
            <meshStandardMaterial color="#fff6c9" emissive="#fbbf24" emissiveIntensity={2.8} />
          </mesh>
          {/* Bookshelf with tiny rolled paper scrolls on top */}
          <RoundedBox args={[1.65, 2.0, 0.5]} radius={0.07} smoothness={3} position={[0.15, 1.25, -1.65]} castShadow>
            <meshStandardMaterial color="#9e6d45" map={woodTex.map} normalMap={woodTex.normalMap} normalScale={STUDIO_NORMAL_060} roughness={0.82} />
          </RoundedBox>
          {[-0.35, 0.0, 0.35].map((sx, si) => (
            <mesh key={`scroll-${si}`} position={[0.15 + sx, 2.34, -1.65]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.09, 0.09, 0.48, 10]} />
              <meshStandardMaterial color="#f3eadb" roughness={0.85} />
            </mesh>
          ))}
          {/* Warm rug */}
          <mesh position={[0, 0.04, 0.2]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[1.65, 24]} />
            <meshStandardMaterial color="#d8c0a0" roughness={0.95} />
          </mesh>
        </group>

        {/* Translucent warm geodesic glass dome */}
        <mesh position={[0, 1.05, 0]}>
          <icosahedronGeometry args={[3.15, 1]} />
          <meshPhysicalMaterial
            color="#ffeec9"
            emissive="#ffae42"
            emissiveIntensity={0.22}
            transparent
            opacity={0.32}
            roughness={0.06}
            metalness={0.04}
            clearcoat={1}
            clearcoatRoughness={0.04}
            ior={1.52}
            reflectivity={0.95}
            envMapIntensity={1.65}
          />
        </mesh>
        {/* Warm wooden geodesic frame struts */}
        <mesh position={[0, 1.05, 0]}>
          <icosahedronGeometry args={[3.19, 1]} />
          <meshStandardMaterial color="#b07b4f" roughness={0.62} wireframe />
        </mesh>

        {/* Cozy arched front doorway */}
        <RoundedBox args={[1.05, 1.45, 0.35]} radius={0.09} smoothness={3} position={[-0.65, 1.35, 3.05]} castShadow>
          <meshStandardMaterial color="#ffe4a3" emissive="#f59e0b" emissiveIntensity={1.35} />
        </RoundedBox>

        {/* Glowing cosmic crystal orb on carved stone pedestal (left of studio) */}
        <group position={[-4.5, 0, 0.8]}>
          <GroundingDustSkirt position={[0, 0.015, 0]} innerRadius={0.78} radius={1.35} opacity={0.82} />
          <ContactShadowDecal position={[0, 0.03, 0]} radius={1.15} opacity={0.36} />
          <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.55, 0.82, 1.1, 16]} />
            <meshStandardMaterial
              color="#a69e94"
              map={stoneTex.map}
              normalMap={stoneTex.normalMap}
              normalScale={STUDIO_NORMAL_070}
              roughnessMap={stoneTex.roughnessMap}
              aoMap={stoneTex.aoMap}
              aoMapIntensity={0.55}
              roughness={0.72}
            />
          </mesh>
          <mesh ref={orbRef} position={[0, 1.65, 0]}>
            <sphereGeometry args={[0.72, 28, 24]} />
            <meshPhysicalMaterial
              color="#a5f3fc"
              emissive="#38bdf8"
              emissiveIntensity={1.45}
              transparent
              opacity={0.85}
              roughness={0.06}
              clearcoat={1}
              clearcoatRoughness={0.04}
              ior={1.6}
              envMapIntensity={1.6}
            />
          </mesh>
          <GlowHalo position={[0, 1.65, 0]} color="#67e8f9" size={3.2} opacity={0.56} />
        </group>

        {/* Small brass tripod telescope */}
        <group position={[-3.4, 0.1, 2.7]} rotation={[0, 0.85, 0]}>
          <mesh position={[0, 0.72, 0]}>
            <cylinderGeometry args={[0.04, 0.22, 1.2, 6]} />
            <meshStandardMaterial color="#6e5038" roughness={0.7} />
          </mesh>
          <mesh position={[0, 1.42, 0]} rotation={[0, 0, 1.05]}>
            <cylinderGeometry args={[0.1, 0.15, 0.95, 12]} />
            <meshStandardMaterial
              color="#c8a256"
              map={metalTex.map}
              normalMap={metalTex.normalMap}
              normalScale={STUDIO_NORMAL_050}
              roughness={0.24}
              metalness={0.86}
              envMapIntensity={1.35}
            />
          </mesh>
        </group>

        {/* Warm interior glow lighting up the entire peak */}
        <GlowHalo position={[0, 2.35, 0.2]} color="#ffcb66" size={6.5} opacity={0.42} pulseSpeed={1.6} />
        <LightPool position={[0, 0.59, 0]} color="#ffbe55" radius={4.8} opacity={0.25} />
        <pointLight position={[0, 2.2, 0.5]} color="#ffbe55" intensity={8.5} distance={17} decay={2} />
      </ZoneInteractable>
    </group>
  );
}
