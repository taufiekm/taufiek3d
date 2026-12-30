import { useMemo } from 'react';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { ZONE_BY_ID } from '../../../data/portfolioData';
import { getTerrainHeight } from '../../../utils/terrain';
import { getBrushedMetalTextures, getSlateTextures } from '../../../utils/proceduralTextures';
import { isMobileDevice } from '../../../utils/device';
import { ContactShadowDecal, GlowHalo, LightPool } from '../GlowHalo';
import { ZoneInteractable } from './ZoneInteractable';

export function LandingPadZone() {
  const [x, , z] = ZONE_BY_ID.arrival.position;
  const y = getTerrainHeight(x, z);
  const isMobile = useMemo(() => isMobileDevice(), []);
  const slateTex = useMemo(() => getSlateTextures(), []);
  const metalTex = useMemo(() => getBrushedMetalTextures(), []);

  return (
    <group position={[x, y, z]}>
      <ZoneInteractable zoneId="arrival" radius={4.6} labelY={3.2}>
        <ContactShadowDecal position={[0, 0.03, 0]} radius={4.85} opacity={0.34} />
        {/* Raised outer metallic rim */}
        <mesh position={[0, 0.08, 0]} receiveShadow castShadow>
          <cylinderGeometry args={[4.2, 4.5, 0.16, 48]} />
          <meshStandardMaterial
            color="#9aa2b0"
            map={metalTex.map}
            normalMap={metalTex.normalMap}
            normalScale={new THREE.Vector2(0.65, 0.65)}
            roughnessMap={metalTex.roughnessMap}
            roughness={0.32}
            metalness={0.76}
            envMapIntensity={1.25}
          />
        </mesh>

        {/* Dark slate circular pad deck */}
        <mesh position={[0, 0.17, 0]} receiveShadow>
          <cylinderGeometry args={[3.72, 3.72, 0.06, 48]} />
          <meshStandardMaterial
            color="#4a505c"
            map={slateTex.map}
            normalMap={slateTex.normalMap}
            normalScale={new THREE.Vector2(0.55, 0.55)}
            roughnessMap={slateTex.roughnessMap}
            roughness={0.58}
            metalness={0.28}
            envMapIntensity={0.95}
          />
        </mesh>

        {/* Four subtle glowing inner rings */}
        <mesh position={[0, 0.21, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[2.55, 2.7, 48]} />
          <meshStandardMaterial
            color="#ffe394"
            emissive="#f5b841"
            emissiveIntensity={1.2}
            roughness={0.3}
          />
        </mesh>
        <mesh position={[0, 0.21, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.38, 1.48, 48]} />
          <meshStandardMaterial
            color="#d8dce6"
            emissive="#ffd276"
            emissiveIntensity={0.45}
            roughness={0.4}
          />
        </mesh>

        {/* Four glowing golden corner light bumpers */}
        {[Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75].map((angle, idx) => (
          <group
            key={idx}
            position={[Math.cos(angle) * 4.08, 0.24, Math.sin(angle) * 4.08]}
            rotation={[0, -angle + Math.PI * 0.5, 0]}
          >
            <RoundedBox args={[0.92, 0.28, 0.62]} radius={0.08} smoothness={3} castShadow receiveShadow>
              <meshStandardMaterial
                color="#8a92a0"
                map={metalTex.map}
                normalMap={metalTex.normalMap}
                normalScale={new THREE.Vector2(0.65, 0.65)}
                roughnessMap={metalTex.roughnessMap}
                roughness={0.32}
                metalness={0.76}
                envMapIntensity={1.25}
              />
            </RoundedBox>
            <RoundedBox args={[0.58, 0.14, 0.34]} radius={0.04} smoothness={2} position={[0, 0.17, 0]}>
              <meshStandardMaterial
                color="#fff3b0"
                emissive="#ffca4b"
                emissiveIntensity={1.9}
              />
            </RoundedBox>
            <GlowHalo position={[0, 0.32, 0]} color="#ffd166" size={1.9} opacity={0.55} />
          </group>
        ))}

        {/* Four radial glowing tick strips */}
        {[0, Math.PI * 0.5, Math.PI, Math.PI * 1.5].map((angle, idx) => (
          <mesh
            key={idx}
            position={[Math.cos(angle) * 3.15, 0.215, Math.sin(angle) * 3.15]}
            rotation={[0, -angle, 0]}
          >
            <boxGeometry args={[0.68, 0.04, 0.14]} />
            <meshStandardMaterial
              color="#fff4c8"
              emissive="#ffd166"
              emissiveIntensity={1.6}
            />
          </mesh>
        ))}

        {/* Soft warm pad light & glow pool */}
        <LightPool position={[0, 0.22, 0]} color="#ffcf66" radius={4.2} opacity={0.24} />
        {!isMobile && (
          <pointLight position={[0, 2.2, 0]} color="#ffd580" intensity={3.2} distance={12} decay={2} />
        )}
      </ZoneInteractable>
    </group>
  );
}
