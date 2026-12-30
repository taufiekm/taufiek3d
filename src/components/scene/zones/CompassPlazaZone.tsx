import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ZONE_BY_ID } from '../../../data/portfolioData';
import { getTerrainHeight } from '../../../utils/terrain';
import {
  getBrushedMetalTextures,
  getSlateTextures,
  getStoneBrickTextures,
} from '../../../utils/proceduralTextures';
import { isMobileDevice } from '../../../utils/device';
import { ContactShadowDecal, GlowHalo, LightPool } from '../GlowHalo';
import { ZoneInteractable } from './ZoneInteractable';

function LampPost({ pos }: { pos: [number, number, number] }) {
  const isMobile = useMemo(() => isMobileDevice(), []);
  const metalTex = useMemo(() => getBrushedMetalTextures(), []);
  return (
    <group position={pos}>
      <ContactShadowDecal position={[0, 0.03, 0]} radius={0.58} opacity={0.34} />
      <mesh position={[0, 0.12, 0]} castShadow>
        <cylinderGeometry args={[0.16, 0.22, 0.24, 12]} />
        <meshStandardMaterial
          color="#7a8290"
          map={metalTex.map}
          normalMap={metalTex.normalMap}
          normalScale={new THREE.Vector2(0.55, 0.55)}
          roughnessMap={metalTex.roughnessMap}
          roughness={0.3}
          metalness={0.76}
          envMapIntensity={1.25}
        />
      </mesh>
      <mesh position={[0, 1.0, 0]} castShadow>
        <cylinderGeometry args={[0.06, 0.09, 1.65, 10]} />
        <meshStandardMaterial
          color="#6c7382"
          map={metalTex.map}
          normalMap={metalTex.normalMap}
          normalScale={new THREE.Vector2(0.55, 0.55)}
          roughnessMap={metalTex.roughnessMap}
          roughness={0.3}
          metalness={0.76}
          envMapIntensity={1.25}
        />
      </mesh>
      <mesh position={[0, 1.9, 0]}>
        <sphereGeometry args={[0.19, 16, 16]} />
        <meshStandardMaterial
          color="#fff4c2"
          emissive="#ffd06b"
          emissiveIntensity={2.0}
        />
      </mesh>
      <mesh position={[0, 2.08, 0]}>
        <coneGeometry args={[0.28, 0.16, 12]} />
        <meshStandardMaterial
          color="#5c6370"
          map={metalTex.map}
          normalMap={metalTex.normalMap}
          normalScale={new THREE.Vector2(0.55, 0.55)}
          roughnessMap={metalTex.roughnessMap}
          roughness={0.3}
          metalness={0.76}
          envMapIntensity={1.25}
        />
      </mesh>
      <GlowHalo position={[0, 1.9, 0]} color="#ffd166" size={1.9} opacity={0.62} />
      {!isMobile && (
        <pointLight position={[0, 1.85, 0]} color="#ffd57a" intensity={2.8} distance={9} decay={2} />
      )}
    </group>
  );
}

export function CompassPlazaZone() {
  const [x, , z] = ZONE_BY_ID.hub.position;
  const y = getTerrainHeight(x, z);
  const starGroupRef = useRef<THREE.Group | null>(null);
  const slateTex = useMemo(() => getSlateTextures(), []);
  const stoneTex = useMemo(() => getStoneBrickTextures(), []);

  useFrame((state) => {
    if (starGroupRef.current) {
      starGroupRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.25) * 0.05;
    }
  });

  return (
    <group position={[x, y, z]}>
      <ZoneInteractable zoneId="hub" radius={4.4} labelY={2.8}>
        <ContactShadowDecal position={[0, 0.03, 0]} radius={4.55} opacity={0.3} />
        {/* Outer stone border */}
        <mesh position={[0, 0.07, 0]} receiveShadow>
          <cylinderGeometry args={[4.1, 4.25, 0.14, 48]} />
          <meshStandardMaterial color="#d8cec4" map={stoneTex.map} normalMap={stoneTex.normalMap} normalScale={new THREE.Vector2(0.65, 0.65)} roughness={0.82} />
        </mesh>

        {/* Dark slate circular compass inlay */}
        <mesh position={[0, 0.15, 0]} receiveShadow>
          <cylinderGeometry args={[3.72, 3.72, 0.05, 48]} />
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
        <LightPool position={[0, 0.21, 0]} color="#ffd675" radius={3.6} opacity={0.28} />

        {/* Glowing golden outer & inner orbital rings */}
        <mesh position={[0, 0.185, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[3.5, 3.68, 56]} />
          <meshStandardMaterial
            color="#fff2b8"
            emissive="#ffd06b"
            emissiveIntensity={1.6}
          />
        </mesh>
        <mesh position={[0, 0.185, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[2.15, 2.26, 48]} />
          <meshStandardMaterial
            color="#ffe8a6"
            emissive="#f5be4f"
            emissiveIntensity={1.35}
          />
        </mesh>
        <mesh position={[0, 0.19, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.52, 0.72, 32]} />
          <meshStandardMaterial
            color="#fff6d1"
            emissive="#ffd46e"
            emissiveIntensity={1.8}
          />
        </mesh>

        {/* 8-point golden compass star (nested Y rotation so all points radiate cleanly outward) */}
        <group ref={starGroupRef} position={[0, 0.2, 0]}>
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
            const isMajor = i % 2 === 0;
            const len = isMajor ? 3.25 : 2.15;
            const w = isMajor ? 0.34 : 0.22;
            const angle = (i * Math.PI) / 4;
            return (
              <group key={i} rotation={[0, angle, 0]}>
                <mesh
                  position={[0, 0, len * 0.5]}
                  rotation={[Math.PI / 2, 0, 0]}
                  scale={[1, 1, 0.14]}
                >
                  <coneGeometry args={[w, len, 4]} />
                  <meshStandardMaterial
                    color="#fff5cc"
                    emissive="#ffd268"
                    emissiveIntensity={isMajor ? 1.85 : 1.3}
                    roughness={0.3}
                  />
                </mesh>
              </group>
            );
          })}
        </group>

        {/* Flanking warm street lamps */}
        <LampPost pos={[-4.5, 0, -1.8]} />
        <LampPost pos={[4.5, 0, -1.8]} />
      </ZoneInteractable>
    </group>
  );
}
