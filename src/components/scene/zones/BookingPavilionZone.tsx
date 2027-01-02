import { Suspense, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { ZONE_BY_ID } from '../../../data/portfolioData';
import { getTerrainHeight } from '../../../utils/terrain';
import {
  getPlasterTextures,
  getStoneBrickTextures,
  getWaterRippleTextures,
} from '../../../utils/proceduralTextures';
import { isMobileDevice } from '../../../utils/device';
import { ContactShadowDecal, GlowHalo, GroundingDustSkirt, LightPool } from '../GlowHalo';
import { ZoneInteractable } from './ZoneInteractable';

const DESERT_BUSHES_GLB_URL = `${import.meta.env.BASE_URL}models/desert-bushes.glb`;
const BOOKA_NORMAL_045 = new THREE.Vector2(0.45, 0.45);
const BOOKA_NORMAL_050 = new THREE.Vector2(0.5, 0.5);
const BOOKA_NORMAL_055 = new THREE.Vector2(0.55, 0.55);
const BOOKA_NORMAL_060 = new THREE.Vector2(0.6, 0.6);

function BookaBushCrown({
  variant = 'bush_c',
  position,
  scale,
  rotationY = 0,
}: {
  variant?: 'bush_c' | 'bush_d';
  position: [number, number, number];
  scale: number;
  rotationY?: number;
}) {
  const gltf = useGLTF(DESERT_BUSHES_GLB_URL);
  const mesh = useMemo<THREE.Mesh | null>(() => {
    let target: THREE.Mesh | null = null;
    let first: THREE.Mesh | null = null;
    gltf.scene.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        if (!first) first = child as THREE.Mesh;
        if (child.name === variant) target = child as THREE.Mesh;
      }
    });
    return target ?? first;
  }, [gltf.scene, variant]);

  const mat = useMemo(() => {
    const raw = mesh?.material;
    const src = (Array.isArray(raw) ? raw[0] : raw) as THREE.MeshStandardMaterial | undefined;
    return new THREE.MeshStandardMaterial({
      color: new THREE.Color('#cde6b8'),
      map: src?.map ?? null,
      normalMap: src?.normalMap ?? null,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughnessMap: src?.roughnessMap ?? null,
      roughness: 0.78,
      metalness: 0.0,
      alphaTest: 0.24,
      transparent: false,
      depthWrite: true,
      side: THREE.DoubleSide,
      envMapIntensity: 0.95,
    });
  }, [mesh]);

  useEffect(() => {
    return () => {
      mat.dispose();
    };
  }, [mat]);

  if (!mesh) return null;

  return (
    <mesh
      geometry={mesh.geometry}
      material={mat}
      position={position}
      rotation={[0, rotationY, 0]}
      scale={scale}
      receiveShadow
    />
  );
}

function PottedPlant({ pos, scale = 1 }: { pos: [number, number, number]; scale?: number }) {
  const plasterTex = useMemo(() => getPlasterTextures(), []);
  return (
    <group position={pos} scale={scale}>
      <ContactShadowDecal position={[0, 0.02, 0]} radius={0.42} opacity={0.32} />
      <mesh position={[0, 0.22, 0]} castShadow>
        <cylinderGeometry args={[0.26, 0.2, 0.44, 12]} />
        <meshStandardMaterial
          color="#c97d63"
          map={plasterTex.map}
          normalMap={plasterTex.normalMap}
          normalScale={BOOKA_NORMAL_045}
          roughnessMap={plasterTex.roughnessMap}
          aoMap={plasterTex.aoMap}
          aoMapIntensity={0.55}
          roughness={0.82}
        />
      </mesh>
      <Suspense fallback={null}>
        <BookaBushCrown
          variant="bush_c"
          position={[0, 0.38, 0]}
          scale={1.45}
          rotationY={pos[0] * 1.7 + pos[2]}
        />
      </Suspense>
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
      <GroundingDustSkirt position={[0, 0.015, 0]} innerRadius={radius * 0.88} radius={radius * 1.42} opacity={0.82} />
      <ContactShadowDecal position={[0, 0.03, 0]} radius={radius * 1.24} opacity={0.36} />
      {/* Smooth cream/white dome body with soft hand-sculpted plaster */}
      <mesh position={[0, height * 0.5, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[radius, radius * 1.04, height, 28]} />
        <meshStandardMaterial
          color="#ebe5dc"
          map={plasterTex.map}
          normalMap={plasterTex.normalMap}
          normalScale={BOOKA_NORMAL_045}
          roughnessMap={plasterTex.roughnessMap}
          roughness={0.68}
        />
      </mesh>
      <mesh position={[0, height, 0]} scale={[1, 0.72, 1]} castShadow receiveShadow>
        <sphereGeometry args={[radius, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
        <meshStandardMaterial
          color="#f2ece3"
          map={plasterTex.map}
          normalMap={plasterTex.normalMap}
          normalScale={BOOKA_NORMAL_045}
          roughnessMap={plasterTex.roughnessMap}
          aoMap={plasterTex.aoMap}
          aoMapIntensity={0.55}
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
          <meshStandardMaterial
            color="#dcd4c9"
            map={stoneTex.map}
            normalMap={stoneTex.normalMap}
            normalScale={BOOKA_NORMAL_050}
            roughnessMap={stoneTex.roughnessMap}
            aoMap={stoneTex.aoMap}
            aoMapIntensity={0.55}
            roughness={0.72}
          />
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
        <RoundedBox args={[1.38, 0.24, 0.7]} radius={0.06} smoothness={3} position={[0, 0.12, 0.45]} receiveShadow castShadow>
          <meshStandardMaterial
            color="#dad2c8"
            map={stoneTex.map}
            normalMap={stoneTex.normalMap}
            normalScale={BOOKA_NORMAL_050}
            roughnessMap={stoneTex.roughnessMap}
            aoMap={stoneTex.aoMap}
            aoMapIntensity={0.55}
            roughness={0.82}
          />
        </RoundedBox>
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

// Serene expanding aqua ripple ring & gently rising spa mist/shimmer motes
function PoolMistShimmer() {
  const ringRef = useRef<THREE.Mesh | null>(null);
  const ringMatRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const motesRef = useRef<THREE.InstancedMesh | null>(null);
  const count = useMemo(() => (isMobileDevice() ? 8 : 14), []);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const motes = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        angle: (i / count) * Math.PI * 2 + (i % 3) * 0.5,
        radius: 0.18 + ((i * 5) % 8) * 0.095,
        speed: 0.14 + ((i * 3) % 5) * 0.024,
        phase: (i * 0.43) % 1,
        scale: 0.72 + (i % 3) * 0.25,
      })),
    [count]
  );

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const prog = (t % 3.2) / 3.2;
    if (ringRef.current) {
      ringRef.current.scale.setScalar(0.15 + prog * 0.93);
    }
    if (ringMatRef.current) {
      ringMatRef.current.opacity = (1 - prog) * 0.34 * Math.min(1, prog * 5);
    }

    const mesh = motesRef.current;
    if (!mesh) return;
    for (let i = 0; i < count; i++) {
      const m = motes[i];
      const mp = (t * m.speed + m.phase) % 1;
      const y = 0.05 + mp * 1.1;
      const sway = Math.sin(t * 0.9 + i) * 0.08;
      const s = m.scale * Math.sin(mp * Math.PI);
      dummy.position.set(
        Math.cos(m.angle) * (m.radius + sway),
        y,
        Math.sin(m.angle) * (m.radius - sway)
      );
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <group position={[0, 0.18, 0]}>
      <mesh ref={ringRef} position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
        <ringGeometry args={[0.92, 1.0, 32]} />
        <meshBasicMaterial
          ref={ringMatRef}
          color="#a5f3fc"
          transparent
          opacity={0.2}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      <instancedMesh
        ref={motesRef}
        args={[undefined, undefined, count]}
        raycast={() => null}
        frustumCulled={false}
      >
        <sphereGeometry args={[0.048, 8, 8]} />
        <meshBasicMaterial
          color="#ccf7ff"
          transparent
          opacity={0.55}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </instancedMesh>
    </group>
  );
}

export function BookingPavilionZone() {
  const isMobile = useMemo(() => isMobileDevice(), []);
  const [x, , z] = ZONE_BY_ID.booking.position;
  const y = getTerrainHeight(x, z);
  const plasterTex = useMemo(() => getPlasterTextures(), []);
  const stoneTex = useMemo(() => getStoneBrickTextures(), []);
  const waterTex = useMemo(() => getWaterRippleTextures(), []);
  const waterMatRef = useRef<THREE.MeshPhysicalMaterial | null>(null);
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

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    waterTex.normalMap.offset.x = (waterTex.normalMap.offset.x + delta * 0.04) % 1;
    waterTex.normalMap.offset.y = (waterTex.normalMap.offset.y + delta * 0.025) % 1;
    if (waterMatRef.current) {
      waterMatRef.current.emissiveIntensity = 0.48 + Math.sin(state.clock.elapsedTime * 1.4) * 0.14;
    }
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
            <RoundedBox args={[2.52, 0.72, 0.08]} radius={0.025} smoothness={2} castShadow receiveShadow>
              <meshStandardMaterial color="#91c2d6" roughness={0.45} />
            </RoundedBox>
            {/* Clean warm-white clinic signboard backing */}
            <RoundedBox args={[2.42, 0.62, 0.07]} radius={0.025} smoothness={2} position={[0, 0, 0.02]}>
              <meshStandardMaterial
                color="#faf8f5"
                emissive="#fffbf5"
                emissiveIntensity={0.2}
                roughness={0.42}
              />
            </RoundedBox>
            {/* Booka.id logo decal plane (aspect ratio 3.95:1) */}
            <mesh position={[0, 0, 0.062]}>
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
        <RoundedBox args={[2.6, 1.8, 1.65]} radius={0.18} smoothness={3} position={[-1.6, 0.9, -1.0]} rotation={[0, 0.45, 0]} castShadow receiveShadow>
          <meshStandardMaterial
            color="#e8e1d7"
            map={plasterTex.map}
            normalMap={plasterTex.normalMap}
            normalScale={BOOKA_NORMAL_050}
            roughnessMap={plasterTex.roughnessMap}
            aoMap={plasterTex.aoMap}
            aoMapIntensity={0.55}
            roughness={0.68}
          />
        </RoundedBox>
        <RoundedBox args={[1.65, 1.76, 2.6]} radius={0.18} smoothness={3} position={[2.0, 0.88, 0.4]} rotation={[0, -0.58, 0]} castShadow receiveShadow>
          <meshStandardMaterial
            color="#e8e1d7"
            map={plasterTex.map}
            normalMap={plasterTex.normalMap}
            normalScale={BOOKA_NORMAL_050}
            roughnessMap={plasterTex.roughnessMap}
            aoMap={plasterTex.aoMap}
            aoMapIntensity={0.55}
            roughness={0.68}
          />
        </RoundedBox>

        {/* Serene circular glowing aqua water courtyard */}
        <group position={[-0.2, 0, 1.9]}>
          <GroundingDustSkirt position={[0, 0.015, 0]} innerRadius={1.45} radius={2.15} opacity={0.82} />
          <mesh position={[0, 0.08, 0]} receiveShadow>
            <cylinderGeometry args={[1.45, 1.55, 0.16, 32]} />
            <meshStandardMaterial
              color="#dfd6cb"
              map={stoneTex.map}
              normalMap={stoneTex.normalMap}
              normalScale={BOOKA_NORMAL_060}
              roughnessMap={stoneTex.roughnessMap}
              aoMap={stoneTex.aoMap}
              aoMapIntensity={0.55}
              roughness={0.82}
            />
          </mesh>
          <mesh position={[0, 0.17, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[1.15, 32]} />
            <meshPhysicalMaterial
              ref={waterMatRef}
              color="#b8eef5"
              map={waterTex.map}
              normalMap={waterTex.normalMap}
              normalScale={BOOKA_NORMAL_055}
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
          <PoolMistShimmer />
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
            <ContactShadowDecal position={[0, 0.03, 0]} radiusX={1.35} radiusZ={0.62} opacity={0.3} />
            <RoundedBox args={[2.1, 0.32, 0.62]} radius={0.08} smoothness={3} position={[0, 0.16, 0]} castShadow receiveShadow>
              <meshStandardMaterial color="#d8cfc6" map={stoneTex.map} normalMap={stoneTex.normalMap} normalScale={BOOKA_NORMAL_060} roughness={0.82} />
            </RoundedBox>
            {bed.flowers.map((col, fi) => (
              <group key={fi} position={[-0.65 + fi * 0.65, 0.36, 0]}>
                <Suspense fallback={null}>
                  <BookaBushCrown
                    variant="bush_d"
                    position={[0, 0.02, 0]}
                    scale={1.65}
                    rotationY={bi * 2.1 + fi * 1.4}
                  />
                </Suspense>
                <mesh position={[0, 0.28, 0]}>
                  <sphereGeometry args={[0.095, 10, 8]} />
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
        {!isMobile && (
          <pointLight position={[0.4, 2.4, 0.8]} color="#ffd58c" intensity={4.8} distance={12} decay={2} />
        )}
      </ZoneInteractable>
    </group>
  );
}
