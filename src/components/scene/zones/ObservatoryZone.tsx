import { useMemo } from 'react';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { ZONE_BY_ID } from '../../../data/portfolioData';
import { getTerrainHeight } from '../../../utils/terrain';
import {
  getBrushedMetalTextures,
  getPlasterTextures,
  getSlateTextures,
  getStoneBrickTextures,
  getWoodPlankTextures,
} from '../../../utils/proceduralTextures';
import { ContactShadowDecal, GlowHalo, GroundingDustSkirt, LightPool } from '../GlowHalo';
import { ZoneInteractable } from './ZoneInteractable';

const OBS_NORMAL_045 = new THREE.Vector2(0.45, 0.45);
const OBS_NORMAL_050 = new THREE.Vector2(0.5, 0.5);
const OBS_NORMAL_055 = new THREE.Vector2(0.55, 0.55);
const OBS_NORMAL_060 = new THREE.Vector2(0.6, 0.6);
const OBS_NORMAL_070 = new THREE.Vector2(0.7, 0.7);
const OBS_NORMAL_075 = new THREE.Vector2(0.75, 0.75);

// Clean, plain white-and-grey dome observatories.
// STRICTLY NO social media icons, NO text signs, NO logos, NO phone numbers.
function PlainObservatoryDome({
  pos,
  withTelescope = false,
  scale = 1,
}: {
  pos: [number, number, number];
  withTelescope?: boolean;
  scale?: number;
}) {
  const plasterTex = useMemo(() => getPlasterTextures(), []);
  const metalTex = useMemo(() => getBrushedMetalTextures(), []);
  const woodTex = useMemo(() => getWoodPlankTextures(), []);
  return (
    <group position={pos} scale={scale}>
      <GroundingDustSkirt position={[0, 0.015, 0]} innerRadius={1.35} radius={2.25} opacity={0.85} />
      <ContactShadowDecal position={[0, 0.03, 0]} radius={2.0} opacity={0.36} />
      {/* Circular base with soft plaster */}
      <mesh position={[0, 0.85, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.55, 1.68, 1.7, 28]} />
        <meshStandardMaterial
          color="#e6e2dc"
          map={plasterTex.map}
          normalMap={plasterTex.normalMap}
          normalScale={OBS_NORMAL_055}
          roughnessMap={plasterTex.roughnessMap}
          aoMap={plasterTex.aoMap}
          aoMapIntensity={0.55}
          roughness={0.65}
        />
      </mesh>
      {/* Subtle brushed gold trim band */}
      <mesh position={[0, 1.72, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.56, 0.08, 10, 32]} />
        <meshStandardMaterial
          color="#d4ad5a"
          map={metalTex.map}
          normalMap={metalTex.normalMap}
          normalScale={OBS_NORMAL_050}
          roughness={0.24}
          metalness={0.86}
          envMapIntensity={1.35}
        />
      </mesh>
      {/* Clean plain dome with subtle brushed metal finish (zero text/logos) */}
      <mesh position={[0, 1.72, 0]} castShadow receiveShadow>
        <sphereGeometry args={[1.54, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
        <meshStandardMaterial
          color="#d8dbe0"
          map={metalTex.map}
          normalMap={metalTex.normalMap}
          normalScale={OBS_NORMAL_050}
          roughnessMap={metalTex.roughnessMap}
          roughness={0.34}
          metalness={0.44}
          envMapIntensity={1.15}
        />
      </mesh>
      {/* Warm wooden doorway */}
      <RoundedBox args={[0.68, 1.1, 0.14]} radius={0.04} smoothness={2} position={[0, 0.62, 1.56]}>
        <meshStandardMaterial
          color="#b48358"
          map={woodTex.map}
          normalMap={woodTex.normalMap}
          normalScale={OBS_NORMAL_050}
          roughnessMap={woodTex.roughnessMap}
          aoMap={woodTex.aoMap}
          aoMapIntensity={0.55}
          emissive="#f59e0b"
          emissiveIntensity={0.2}
          roughness={0.68}
        />
      </RoundedBox>

      {withTelescope ? (
        <group position={[0.2, 2.55, 0.5]} rotation={[-0.65, 0.35, 0]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.32, 0.42, 1.85, 16]} />
            <meshStandardMaterial
              color="#c8a256"
              map={metalTex.map}
              normalMap={metalTex.normalMap}
              normalScale={OBS_NORMAL_050}
              roughness={0.24}
              metalness={0.86}
              envMapIntensity={1.35}
            />
          </mesh>
          <mesh position={[0, 0.96, 0]}>
            <cylinderGeometry args={[0.36, 0.36, 0.16, 16]} />
            <meshStandardMaterial color="#d8b86e" roughness={0.24} metalness={0.86} envMapIntensity={1.35} />
          </mesh>
          <mesh position={[0, 1.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.28, 16]} />
            <meshPhysicalMaterial
              color="#9fd4e8"
              emissive="#67e8f9"
              emissiveIntensity={0.65}
              roughness={0.05}
              clearcoat={1}
              clearcoatRoughness={0.04}
              ior={1.52}
              envMapIntensity={1.6}
            />
          </mesh>
        </group>
      ) : (
        <mesh position={[0, 2.25, 1.32]} rotation={[0.22, 0, 0]}>
          <circleGeometry args={[0.56, 20]} />
          <meshPhysicalMaterial
            color="#a6d2e6"
            roughness={0.05}
            metalness={0.18}
            clearcoat={1}
            clearcoatRoughness={0.04}
            ior={1.52}
            envMapIntensity={1.6}
          />
        </mesh>
      )}
    </group>
  );
}

export function ObservatoryZone() {
  const [x, , z] = ZONE_BY_ID.observatory.position;
  const y = getTerrainHeight(x, z);
  const slateTex = useMemo(() => getSlateTextures(), []);
  const stoneTex = useMemo(() => getStoneBrickTextures(), []);
  const metalTex = useMemo(() => getBrushedMetalTextures(), []);

  return (
    <group position={[x, y, z]}>
      <ZoneInteractable zoneId="observatory" radius={6.2} labelY={5.0}>
        <GroundingDustSkirt position={[0, 0.015, 0]} innerRadius={5.05} radius={6.7} opacity={0.85} />
        <ContactShadowDecal position={[0, 0.03, 0]} radius={6.25} opacity={0.34} />
        {/* Elevated circular stone deck with carved stone normal relief */}
        <mesh position={[0, 0.12, 0]} receiveShadow castShadow>
          <cylinderGeometry args={[5.55, 5.85, 0.24, 48]} />
          <meshStandardMaterial
            color="#cfc8c0"
            map={stoneTex.map}
            normalMap={stoneTex.normalMap}
            normalScale={OBS_NORMAL_075}
            roughness={0.82}
          />
        </mesh>

        {/* Curved miniature stone balustrade pillars along front & back terrace rim */}
        {[0.38, 0.62, 0.86, 1.1, 1.34, 2.02, 2.26, 2.5, 2.74, -0.55, -0.85, -1.15, -2.0, -2.3].map((ang, bi) => (
          <group key={`bal-${bi}`} position={[Math.sin(ang) * 5.28, 0.56, Math.cos(ang) * 5.28]} rotation={[0, ang, 0]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.11, 0.13, 0.62, 8]} />
              <meshStandardMaterial color="#d2c9c0" map={stoneTex.map} roughness={0.82} />
            </mesh>
            <RoundedBox args={[0.3, 0.1, 0.3]} radius={0.03} smoothness={2} position={[0, 0.34, 0]}>
              <meshStandardMaterial color="#dfd8d0" roughness={0.78} />
            </RoundedBox>
          </group>
        ))}

        {/* Two miniature brass sighting scopes on east terrace rim (zero text/logos) */}
        {[[3.1, 4.1], [4.2, 2.7]].map(([sx, sz], si) => (
          <group key={`scope-${si}`} position={[sx, 0.25, sz]} rotation={[0, -0.6 + si * 0.2, 0]}>
            <mesh position={[0, 0.45, 0]}>
              <cylinderGeometry args={[0.04, 0.08, 0.88, 8]} />
              <meshStandardMaterial color="#6e7682" roughness={0.5} metalness={0.45} />
            </mesh>
            <mesh position={[0, 0.92, 0]} rotation={[0.85, 0, 0]}>
              <cylinderGeometry args={[0.08, 0.12, 0.68, 12]} />
              <meshStandardMaterial
                color="#c8a256"
                map={metalTex.map}
                normalMap={metalTex.normalMap}
                normalScale={OBS_NORMAL_045}
                roughness={0.24}
                metalness={0.86}
                envMapIntensity={1.35}
              />
            </mesh>
          </group>
        ))}

        {/* Dark slate celestial star-map plaza */}
        <mesh position={[0, 0.25, 0]} receiveShadow>
          <cylinderGeometry args={[4.7, 4.7, 0.06, 48]} />
          <meshStandardMaterial
            color="#455061"
            map={slateTex.map}
            normalMap={slateTex.normalMap}
            normalScale={OBS_NORMAL_060}
            roughnessMap={slateTex.roughnessMap}
            aoMap={slateTex.aoMap}
            aoMapIntensity={0.55}
            roughness={0.72}
            metalness={0.2}
          />
        </mesh>
        <LightPool position={[0, 0.31, 0]} color="#facc15" radius={4.5} opacity={0.22} />

        {/* Purely geometric golden orbital rings & star nodes (NO text/icons) */}
        {[1.1, 2.25, 3.45, 4.4].map((r, idx) => (
          <mesh key={idx} position={[0, 0.29, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[r - 0.06, r, 56]} />
            <meshStandardMaterial
              color="#fff0b8"
              emissive="#facc15"
              emissiveIntensity={1.55}
            />
          </mesh>
        ))}

        {/* Golden star node dots along the orbital rings */}
        {[
          [0, 1.1],
          [1.6, 1.58],
          [-2.05, 0.92],
          [2.85, -1.9],
          [-2.6, -2.2],
          [0.5, -3.4],
          [-1.0, 3.25],
          [3.15, 1.35],
        ].map(([sx, sz], idx) => (
          <mesh key={idx} position={[sx, 0.305, sz]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[idx % 3 === 0 ? 0.2 : 0.13, 14]} />
            <meshStandardMaterial
              color="#fff8d6"
              emissive="#fde047"
              emissiveIntensity={2.0}
            />
          </mesh>
        ))}

        {/* Two clean, plain white-and-grey dome observatories */}
        <PlainObservatoryDome pos={[-4.8, 0.1, -0.4]} withTelescope scale={1.08} />
        <PlainObservatoryDome pos={[4.5, 0.1, 0.8]} scale={0.95} />

        {/* Small stone archway stairs approaching front edge */}
        <RoundedBox args={[1.9, 0.45, 2.2]} radius={0.08} smoothness={3} position={[-1.9, -0.45, 5.2]} rotation={[0.45, 0.2, 0]} castShadow receiveShadow>
          <meshStandardMaterial
            color="#b8b2ac"
            map={stoneTex.map}
            normalMap={stoneTex.normalMap}
            normalScale={OBS_NORMAL_070}
            roughnessMap={stoneTex.roughnessMap}
            aoMap={stoneTex.aoMap}
            aoMapIntensity={0.55}
            roughness={0.86}
          />
        </RoundedBox>
        <RoundedBox args={[1.9, 0.45, 2.2]} radius={0.08} smoothness={3} position={[1.9, -0.45, 5.2]} rotation={[0.45, -0.2, 0]} castShadow receiveShadow>
          <meshStandardMaterial
            color="#b8b2ac"
            map={stoneTex.map}
            normalMap={stoneTex.normalMap}
            normalScale={OBS_NORMAL_070}
            roughnessMap={stoneTex.roughnessMap}
            aoMap={stoneTex.aoMap}
            aoMapIntensity={0.55}
            roughness={0.86}
          />
        </RoundedBox>

        {/* Warm ambient lamps on plaza rim */}
        {[
          [-3.8, 3.6],
          [3.8, 3.4],
          [-2.8, -3.9],
          [2.8, -3.9],
        ].map(([lx, lz], idx) => (
          <group key={idx} position={[lx, 0.22, lz]}>
            <mesh position={[0, 0.55, 0]}>
              <cylinderGeometry args={[0.05, 0.08, 1.1, 8]} />
              <meshStandardMaterial color="#5c606b" />
            </mesh>
            <mesh position={[0, 1.16, 0]}>
              <sphereGeometry args={[0.14, 12, 12]} />
              <meshStandardMaterial color="#fff3c4" emissive="#fbbf24" emissiveIntensity={1.9} />
            </mesh>
            <GlowHalo position={[0, 1.16, 0]} color="#ffd166" size={1.5} opacity={0.56} />
          </group>
        ))}
      </ZoneInteractable>
    </group>
  );
}
