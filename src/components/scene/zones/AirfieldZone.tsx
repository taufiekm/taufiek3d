import { AirfieldGround } from "./AirfieldGround";
import { Suspense, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox, useAnimations, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { ZONE_BY_ID } from '../../../data/portfolioData';
import { getTerrainHeight } from '../../../utils/terrain';
import {
  getBrushedMetalTextures,
  getCorrugatedRoofTextures,
  getGlowSpriteTexture,
  getRockWallTextures,
  getAsphaltTextures,
  getWindsockTextures,
  getWoodPlankTextures,
} from '../../../utils/proceduralTextures';
import { ContactShadowDecal, GlowHalo } from '../GlowHalo';
import { ZoneInteractable } from './ZoneInteractable';
import { isMobileDevice } from '../../../utils/device';

const ATC_TOWER_GLB_URL = `${import.meta.env.BASE_URL}models/atc-tower.glb`;
const AIRPLANE_GLB_URL = `${import.meta.env.BASE_URL}models/airfield-airplane.glb`;
const MARSHALLER_GLB_URL = `${import.meta.env.BASE_URL}models/airfield-marshaller.glb`;
const PILOT_GLB_URL = `${import.meta.env.BASE_URL}models/airfield-pilot.glb`;
const COPILOT_GLB_URL = `${import.meta.env.BASE_URL}models/airfield-copilot.glb`;
const STUDENT_GLB_URL = `${import.meta.env.BASE_URL}models/airfield-student.glb`;
useGLTF.preload(ATC_TOWER_GLB_URL);
useGLTF.preload(AIRPLANE_GLB_URL);
useGLTF.preload(MARSHALLER_GLB_URL);
useGLTF.preload(PILOT_GLB_URL);
useGLTF.preload(COPILOT_GLB_URL);
useGLTF.preload(STUDENT_GLB_URL);

function AtcTowerModel() {
  const gltf = useGLTF(ATC_TOWER_GLB_URL);
  const scene = useMemo(() => {
    const cloned = gltf.scene.clone(true);
    cloned.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        const mat = mesh.material as THREE.MeshStandardMaterial;
        if (mat && mat.isMeshStandardMaterial) {
          mat.color.set('#ffebd9');
          mat.envMapIntensity = 0.78;
          mat.needsUpdate = true;
        }
      }
    });
    return cloned;
  }, [gltf.scene]);

  return <primitive object={scene} />;
}

const NORMAL_045 = new THREE.Vector2(0.45, 0.45);
const NORMAL_055 = new THREE.Vector2(0.55, 0.55);
const NORMAL_060 = new THREE.Vector2(0.6, 0.6);
const NORMAL_085 = new THREE.Vector2(0.85, 0.85);
const NORMAL_115 = new THREE.Vector2(1.15, 1.15);
const NORMAL_125 = new THREE.Vector2(1.25, 1.25);

function AirfieldAirplaneModel({ pos }: { pos: [number, number, number] }) {
  const gltf = useGLTF(AIRPLANE_GLB_URL);
  const airframeRef = useRef<THREE.Group | null>(null);
  const propRef = useRef<THREE.Object3D | null>(null);
  const propBlurRef = useRef<THREE.Mesh | null>(null);
  const portNavMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const stbdNavMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const portHaloRef = useRef<THREE.Sprite | null>(null);
  const stbdHaloRef = useRef<THREE.Sprite | null>(null);
  const glowTex = useMemo(() => getGlowSpriteTexture(), []);

  const scene = useMemo(() => {
    const cloned = gltf.scene.clone(true);
    cloned.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        const mat = mesh.material as THREE.MeshStandardMaterial;
        if (mat && mat.isMeshStandardMaterial) {
          mat.envMapIntensity = 0.88;
          mat.needsUpdate = true;
        }
      }
    });
    propRef.current = cloned.getObjectByName('Propeller') ?? null;
    return cloned;
  }, [gltf.scene]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (propRef.current) propRef.current.rotation.x += delta * 28;
    if (propBlurRef.current) propBlurRef.current.rotation.z += delta * 34;
    if (airframeRef.current) {
      airframeRef.current.position.y = Math.sin(t * 24) * 0.004;
      airframeRef.current.rotation.z = Math.sin(t * 17) * 0.003;
    }
    const strobe = Math.exp(-Math.pow(((t + 0.8) % 2.6 - 0.2) / 0.07, 2));
    if (portNavMatRef.current) portNavMatRef.current.emissiveIntensity = 1.35 + strobe * 2.4;
    if (stbdNavMatRef.current) stbdNavMatRef.current.emissiveIntensity = 1.35 + strobe * 2.4;
    if (portHaloRef.current) {
      portHaloRef.current.scale.setScalar(0.55 + strobe * 0.62);
      portHaloRef.current.material.opacity = 0.34 + strobe * 0.48;
    }
    if (stbdHaloRef.current) {
      stbdHaloRef.current.scale.setScalar(0.55 + strobe * 0.62);
      stbdHaloRef.current.material.opacity = 0.34 + strobe * 0.48;
    }
  });

  return (
    <group position={pos} rotation={[0, 0.72, 0]}>
      <ContactShadowDecal position={[0, 0.015, 0.05]} radiusX={2.15} radiusZ={1.55} opacity={0.36} />
      <group ref={airframeRef}>
        {/* GLB nose points +X, wings along Z -> rotate -PI/2 around Y so nose faces +Z */}
        <group rotation={[0, -Math.PI / 2, 0]} scale={3.08}>
          <primitive object={scene} />
        </group>
        {/* Ultra-subtle translucent spin-blur ring aligned dead-center with the real spinning 3D propeller */}
        <mesh ref={propBlurRef} position={[0.01, 0.618, 1.49]}>
          <ringGeometry args={[0.075, 0.4, 24]} />
          <meshBasicMaterial
            color="#d8dce3"
            transparent
            opacity={0.08}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
        {/* Port (red) & Starboard (green) wingtip navigation strobe lights */}
        <mesh position={[-2.31, 0.8, 0.04]}>
          <sphereGeometry args={[0.048, 10, 10]} />
          <meshStandardMaterial
            ref={portNavMatRef}
            color="#ff8080"
            emissive="#ff4d4d"
            emissiveIntensity={1.5}
          />
        </mesh>
        <sprite ref={portHaloRef} position={[-2.31, 0.8, 0.04]} scale={[0.55, 0.55, 1]} raycast={() => null}>
          <spriteMaterial
            map={glowTex}
            color="#ff4d4d"
            transparent
            opacity={0.36}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>
        <mesh position={[2.31, 0.8, 0.04]}>
          <sphereGeometry args={[0.048, 10, 10]} />
          <meshStandardMaterial
            ref={stbdNavMatRef}
            color="#86efac"
            emissive="#34d399"
            emissiveIntensity={1.5}
          />
        </mesh>
        <sprite ref={stbdHaloRef} position={[2.31, 0.8, 0.04]} scale={[0.55, 0.55, 1]} raycast={() => null}>
          <spriteMaterial
            map={glowTex}
            color="#34d399"
            transparent
            opacity={0.36}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>
      </group>
    </group>
  );
}

// Rigged ground crew marshaller with glowing orange-amber aviation light sticks
function AirfieldMarshallerModel({
  position,
  rotation = [0, 0, 0],
}: {
  position: [number, number, number];
  rotation?: [number, number, number];
}) {
  const gltf = useGLTF(MARSHALLER_GLB_URL);
  const groupRef = useRef<THREE.Group | null>(null);
  const scene = useMemo(() => {
    const cloned = SkeletonUtils.clone(gltf.scene);
    cloned.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        if ((mesh as THREE.SkinnedMesh).isSkinnedMesh) {
          mesh.frustumCulled = false;
        }
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((raw) => {
          const mat = raw as THREE.MeshStandardMaterial;
          if (mat && mat.isMeshStandardMaterial) {
            if (mat.name.includes('LEDMat')) {
              mat.color.set('#ff8b3d');
              mat.emissive.set('#ff5a14');
              mat.emissiveIntensity = 2.6;
              mat.roughness = 0.2;
            } else {
              mat.envMapIntensity = 0.72;
            }
            mat.needsUpdate = true;
          }
        });
      }
    });
    return cloned;
  }, [gltf.scene]);

  const { actions } = useAnimations(gltf.animations, groupRef);
  useEffect(() => {
    const clip = actions.MarshalGuide ?? Object.values(actions)[0];
    if (clip) {
      clip.reset().fadeIn(0.2).play();
    }
    return () => {
      if (clip) clip.stop();
    };
  }, [actions]);

  return (
    <group position={position} rotation={rotation}>
      <ContactShadowDecal position={[0, 0.01, 0]} radius={0.42} opacity={0.34} />
      <group ref={groupRef} scale={0.9}>
        <primitive object={scene} />
      </group>
    </group>
  );
}

// Rigged 14daypilot flight instructor standing beside hangar entrance
function AirfieldPilotModel({
  position,
  rotation = [0, 0, 0],
}: {
  position: [number, number, number];
  rotation?: [number, number, number];
}) {
  const gltf = useGLTF(PILOT_GLB_URL);
  const groupRef = useRef<THREE.Group | null>(null);
  const scene = useMemo(() => {
    const cloned = SkeletonUtils.clone(gltf.scene);
    cloned.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        if ((mesh as THREE.SkinnedMesh).isSkinnedMesh) {
          mesh.frustumCulled = false;
        }
        const mat = mesh.material as THREE.MeshStandardMaterial;
        if (mat && mat.isMeshStandardMaterial) {
          mat.envMapIntensity = 0.76;
          mat.needsUpdate = true;
        }
      }
    });
    return cloned;
  }, [gltf.scene]);

  const { actions } = useAnimations(gltf.animations, groupRef);
  useEffect(() => {
    const clip = actions.IdleBriefing ?? Object.values(actions)[0];
    if (clip) {
      clip.reset().fadeIn(0.2).play();
    }
    return () => {
      if (clip) clip.stop();
    };
  }, [actions]);

  return (
    <group position={position} rotation={rotation}>
      <ContactShadowDecal position={[0, 0.02, 0]} radius={0.42} opacity={0.34} />
      <group ref={groupRef} scale={0.92}>
        <primitive object={scene} />
      </group>
    </group>
  );
}

// Rigged co-pilot chatting face-to-face with the flight instructor
function AirfieldCopilotModel({
  position,
  rotation = [0, 0, 0],
}: {
  position: [number, number, number];
  rotation?: [number, number, number];
}) {
  const gltf = useGLTF(COPILOT_GLB_URL);
  const groupRef = useRef<THREE.Group | null>(null);
  const scene = useMemo(() => {
    const cloned = SkeletonUtils.clone(gltf.scene);
    cloned.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        if ((mesh as THREE.SkinnedMesh).isSkinnedMesh) {
          mesh.frustumCulled = false;
        }
        const mat = mesh.material as THREE.MeshStandardMaterial;
        if (mat && mat.isMeshStandardMaterial) {
          mat.envMapIntensity = 0.76;
          mat.needsUpdate = true;
        }
      }
    });
    return cloned;
  }, [gltf.scene]);

  const { actions } = useAnimations(gltf.animations, groupRef);
  useEffect(() => {
    const clip = actions.IdleListenChat ?? Object.values(actions)[0];
    if (clip) {
      clip.reset().fadeIn(0.2).play();
    }
    return () => {
      if (clip) clip.stop();
    };
  }, [actions]);

  return (
    <group position={position} rotation={rotation}>
      <ContactShadowDecal position={[0, 0.02, 0]} radius={0.42} opacity={0.34} />
      <group ref={groupRef} scale={0.87}>
        <primitive object={scene} />
      </group>
    </group>
  );
}

// Rigged young aviator student seated on the wooden bench swinging legs & watching the runway
function AirfieldStudentModel({
  position,
  rotation = [0, 0, 0],
}: {
  position: [number, number, number];
  rotation?: [number, number, number];
}) {
  const gltf = useGLTF(STUDENT_GLB_URL);
  const groupRef = useRef<THREE.Group | null>(null);
  const scene = useMemo(() => {
    const cloned = SkeletonUtils.clone(gltf.scene);
    cloned.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        if ((mesh as THREE.SkinnedMesh).isSkinnedMesh) {
          mesh.frustumCulled = false;
        }
        const mat = mesh.material as THREE.MeshStandardMaterial;
        if (mat && mat.isMeshStandardMaterial) {
          mat.envMapIntensity = 0.78;
          mat.needsUpdate = true;
        }
      }
    });
    return cloned;
  }, [gltf.scene]);

  const { actions } = useAnimations(gltf.animations, groupRef);
  useEffect(() => {
    const clip = actions.SitBenchWatch ?? Object.values(actions)[0];
    if (clip) {
      clip.reset().fadeIn(0.2).play();
    }
    return () => {
      if (clip) clip.stop();
    };
  }, [actions]);

  return (
    <group position={position} rotation={rotation}>
      <group ref={groupRef} scale={0.72}>
        <primitive object={scene} />
      </group>
    </group>
  );
}

export function AirfieldZone() {
  const isMobile = useMemo(() => isMobileDevice(), []);
  const [x, , z] = ZONE_BY_ID.pilot.position;
  const y = getTerrainHeight(x, z);
  const asphaltTex = useMemo(() => getAsphaltTextures(), []);
  const rockWallTex = useMemo(() => getRockWallTextures(), []);
  const roofTex = useMemo(() => getCorrugatedRoofTextures(), []);
  const metalTex = useMemo(() => getBrushedMetalTextures(), []);
  const woodTex = useMemo(() => getWoodPlankTextures(), []);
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
  const sockRef = useRef<THREE.Group | null>(null);
  const towerBeaconMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const towerBeaconHaloRef = useRef<THREE.Sprite | null>(null);
  const runwayLightMatRefs = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  const runwayHaloRefs = useRef<(THREE.Sprite | null)[]>([]);

  useEffect(() => {
    return () => {
      pilotLogoTex.dispose();
    };
  }, [pilotLogoTex]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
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

    // Sequential running-light chase wave from approach end (+4.2) toward airplane/hangar (-4.2)
    const wavePos = 4 - ((t * 3.4) % 5);
    for (let idx = 0; idx < 5; idx++) {
      const d = Math.min(Math.abs(idx - wavePos), 5 - Math.abs(idx - wavePos));
      const p = Math.exp(-d * d * 2.6);
      for (const side of [0, 1]) {
        const refIdx = idx * 2 + side;
        const mat = runwayLightMatRefs.current[refIdx];
        if (mat) mat.emissiveIntensity = 0.45 + p * 2.75;
        const halo = runwayHaloRefs.current[refIdx];
        if (halo) {
          halo.scale.setScalar(0.58 + p * 0.98);
          halo.material.opacity = 0.14 + p * 0.56;
        }
      }
    }
  });

  const { pilotLocalY, copilotLocalY } = useMemo(() => {
    const c = Math.cos(-0.32);
    const s = Math.sin(-0.32);
    const toLocalY = (lx: number, lz: number) => {
      const wx = x + c * lx + s * lz;
      const wz = z + 1.4 - s * lx + c * lz;
      return getTerrainHeight(wx, wz) - y - 0.08;
    };
    return {
      pilotLocalY: toLocalY(-2.55, 2.38),
      copilotLocalY: toLocalY(-1.72, 2.62),
    };
  }, [x, y, z]);

  return (
    <group position={[x, y, z]}>
      <ZoneInteractable zoneId="pilot" radius={6.8} labelY={5.8}>
        <AirfieldGround />
        {/* Main weathered asphalt runway */}
        <group position={[0, 0.08, 1.4]} rotation={[0, -0.32, 0]}>
          <RoundedBox args={[10.8, 0.14, 2.7]} radius={0.04} smoothness={2} receiveShadow>
            <meshStandardMaterial
              color="#dce0e6"
              map={asphaltTex.map}
              normalMap={asphaltTex.normalMap}
              normalScale={NORMAL_125}
              roughnessMap={asphaltTex.roughnessMap}
              aoMap={asphaltTex.aoMap}
              aoMapIntensity={0.75}
              roughness={0.9}
            />
          </RoundedBox>
          {/* Apron extension toward golden trail */}
          <RoundedBox args={[4.4, 0.14, 2.4]} radius={0.04} smoothness={2} position={[1.4, 0, 2.15]} receiveShadow>
            <meshStandardMaterial
              color="#dce0e6"
              map={asphaltTex.map}
              normalMap={asphaltTex.normalMap}
              normalScale={NORMAL_125}
              roughnessMap={asphaltTex.roughnessMap}
              aoMap={asphaltTex.aoMap}
              aoMapIntensity={0.75}
              roughness={0.9}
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
          {/* Sequential running amber-gold runway edge lights */}
          {[-4.2, -2.1, 0, 2.1, 4.2].map((lx, idx) => (
            <group key={idx}>
              <mesh position={[lx, 0.15, -1.25]}>
                <sphereGeometry args={[0.1, 10, 10]} />
                <meshStandardMaterial
                  ref={(el) => {
                    runwayLightMatRefs.current[idx * 2] = el;
                  }}
                  color="#fff3b8"
                  emissive="#fbbf24"
                  emissiveIntensity={1.6}
                />
              </mesh>
              <sprite
                ref={(el) => {
                  runwayHaloRefs.current[idx * 2] = el;
                }}
                position={[lx, 0.22, -1.25]}
                scale={[0.95, 0.95, 1]}
                raycast={() => null}
              >
                <spriteMaterial
                  map={glowTex}
                  color="#ffd166"
                  transparent
                  opacity={0.4}
                  depthWrite={false}
                  blending={THREE.AdditiveBlending}
                />
              </sprite>
              <mesh position={[lx, 0.15, 1.25]}>
                <sphereGeometry args={[0.1, 10, 10]} />
                <meshStandardMaterial
                  ref={(el) => {
                    runwayLightMatRefs.current[idx * 2 + 1] = el;
                  }}
                  color="#fff3b8"
                  emissive="#fbbf24"
                  emissiveIntensity={1.6}
                />
              </mesh>
              <sprite
                ref={(el) => {
                  runwayHaloRefs.current[idx * 2 + 1] = el;
                }}
                position={[lx, 0.22, 1.25]}
                scale={[0.95, 0.95, 1]}
                raycast={() => null}
              >
                <spriteMaterial
                  map={glowTex}
                  color="#ffd166"
                  transparent
                  opacity={0.4}
                  depthWrite={false}
                  blending={THREE.AdditiveBlending}
                />
              </sprite>
            </group>
          ))}

          {/* Real color-graded 14daypilot aircraft (registration numbers removed) */}
          <Suspense fallback={null}>
            <AirfieldAirplaneModel pos={[1.55, 0.08, 1.2]} />
          </Suspense>

          {/* Rigged ground crew marshaller with glowing light sticks in front of nose */}
          <Suspense fallback={null}>
            <AirfieldMarshallerModel position={[3.08, 0.08, 2.94]} rotation={[0, 0.72 + Math.PI, 0]} />
          </Suspense>

          {/* Flight instructor & co-pilot chatting in wide-open clear area beside apron (well clear of walls & lamps) */}
          <Suspense fallback={null}>
            <AirfieldPilotModel position={[-2.55, pilotLocalY, 2.38]} rotation={[0, 1.12, 0]} />
            <AirfieldCopilotModel position={[-1.72, copilotLocalY, 2.62]} rotation={[0, -1.95, 0]} />
          </Suspense>

          {/* Striped woven windsock */}
          <group position={[3.3, 0.08, -1.8]}>
            <mesh position={[0, 1.0, 0]}>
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

        {/* Upgraded industrial Mars-aviation hangar matching the Tripo ATC tower */}
        <group position={[-2.35, 0, -2.49]} rotation={[0, -0.32, 0]}>
          <ContactShadowDecal position={[0, 0.03, 0]} radiusX={2.7} radiusZ={2.1} opacity={0.4} />
          <ContactShadowDecal position={[-2.26, 0.03, 0.26]} radius={0.95} opacity={0.34} />

          {/* Heavy warm-sandstone concrete foundation plinth & recessed dark concrete bay floor */}
          <mesh position={[0, 0.08, 0]} receiveShadow castShadow>
            <boxGeometry args={[3.76, 0.16, 2.86]} />
            <meshStandardMaterial
              color="#b8a99a"
              map={asphaltTex.map}
              normalMap={asphaltTex.normalMap}
              normalScale={NORMAL_085}
              roughnessMap={asphaltTex.roughnessMap}
              aoMap={asphaltTex.aoMap}
              aoMapIntensity={0.6}
              roughness={0.9}
            />
          </mesh>
          <mesh position={[0, 0.16, 0]} receiveShadow>
            <boxGeometry args={[3.55, 0.06, 2.65]} />
            <meshStandardMaterial
              color="#9ea4ad"
              map={asphaltTex.map}
              normalMap={asphaltTex.normalMap}
              normalScale={NORMAL_085}
              roughnessMap={asphaltTex.roughnessMap}
              roughness={0.86}
            />
          </mesh>

          {/* Real open recessed masonry hangar walls (left, right, back, upper header) */}
          <mesh position={[-1.515, 1.15, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.62, 2.02, 2.75]} />
            <meshStandardMaterial
              color="#eed6c4"
              map={rockWallTex.map}
              normalMap={rockWallTex.normalMap}
              normalScale={NORMAL_125}
              roughnessMap={rockWallTex.roughnessMap}
              aoMap={rockWallTex.aoMap}
              aoMapIntensity={0.68}
              roughness={0.9}
            />
          </mesh>
          <mesh position={[1.515, 1.15, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.62, 2.02, 2.75]} />
            <meshStandardMaterial
              color="#eed6c4"
              map={rockWallTex.map}
              normalMap={rockWallTex.normalMap}
              normalScale={NORMAL_125}
              roughnessMap={rockWallTex.roughnessMap}
              aoMap={rockWallTex.aoMap}
              aoMapIntensity={0.68}
              roughness={0.9}
            />
          </mesh>
          <mesh position={[0, 1.15, -1.255]} castShadow receiveShadow>
            <boxGeometry args={[2.42, 2.02, 0.24]} />
            <meshStandardMaterial
              color="#c9a892"
              map={rockWallTex.map}
              normalMap={rockWallTex.normalMap}
              normalScale={NORMAL_125}
              roughnessMap={rockWallTex.roughnessMap}
              aoMap={rockWallTex.aoMap}
              aoMapIntensity={0.72}
              roughness={0.92}
            />
          </mesh>
          <mesh position={[0, 1.88, 1.265]} castShadow receiveShadow>
            <boxGeometry args={[2.42, 0.56, 0.22]} />
            <meshStandardMaterial
              color="#eed6c4"
              map={rockWallTex.map}
              normalMap={rockWallTex.normalMap}
              normalScale={NORMAL_125}
              roughnessMap={rockWallTex.roughnessMap}
              aoMap={rockWallTex.aoMap}
              aoMapIntensity={0.68}
              roughness={0.9}
            />
          </mesh>

          {/* Dark slate-steel corner pilasters echoing the Tripo ATC tower */}
          {[-1.82, 1.82].map((cx) =>
            [-1.37, 1.37].map((cz) => (
              <mesh key={`col-${cx}-${cz}`} position={[cx, 1.12, cz]} castShadow receiveShadow>
                <boxGeometry args={[0.12, 2.12, 0.12]} />
                <meshStandardMaterial
                  color="#3c4654"
                  map={metalTex.map}
                  normalMap={metalTex.normalMap}
                  normalScale={NORMAL_055}
                  roughness={0.46}
                  metalness={0.62}
                />
              </mesh>
            ))
          )}

          {/* Steel portal frame around open hangar bay + rolled-up sectional steel door */}
          {[-1.21, 1.21].map((jx) => (
            <mesh key={`jamb-${jx}`} position={[jx, 0.9, 1.32]} castShadow receiveShadow>
              <boxGeometry args={[0.11, 1.52, 0.16]} />
              <meshStandardMaterial
                color="#3c4654"
                map={metalTex.map}
                roughness={0.46}
                metalness={0.62}
              />
            </mesh>
          ))}
          <mesh position={[0, 1.62, 1.32]} castShadow receiveShadow>
            <boxGeometry args={[2.54, 0.12, 0.2]} />
            <meshStandardMaterial
              color="#3c4654"
              map={metalTex.map}
              roughness={0.46}
              metalness={0.62}
            />
          </mesh>
          <mesh position={[0, 1.46, 1.22]} castShadow receiveShadow>
            <boxGeometry args={[2.36, 0.28, 0.12]} />
            <meshStandardMaterial
              color="#5b6c7e"
              map={roofTex.map}
              normalMap={roofTex.normalMap}
              normalScale={NORMAL_085}
              roughnessMap={roofTex.roughnessMap}
              roughness={0.48}
              metalness={0.58}
            />
          </mesh>

          {/* Warm-lit interior workshop visible inside the open bay */}
          <group>
            {/* Wooden workbench + dark steel legs */}
            <mesh position={[-0.25, 0.66, -0.78]} castShadow receiveShadow>
              <boxGeometry args={[1.65, 0.08, 0.58]} />
              <meshStandardMaterial
                color="#a87a52"
                map={woodTex.map}
                normalMap={woodTex.normalMap}
                normalScale={NORMAL_085}
                roughness={0.82}
              />
            </mesh>
            {[-0.95, 0.45].map((lx) => (
              <mesh key={`wleg-${lx}`} position={[lx, 0.41, -0.78]}>
                <boxGeometry args={[0.07, 0.44, 0.46]} />
                <meshStandardMaterial color="#3c4654" roughness={0.5} metalness={0.55} />
              </mesh>
            ))}
            {/* Red mechanic rolling tool chest with horizontal brushed-steel drawer handles */}
            <mesh position={[0.82, 0.48, -0.68]} castShadow receiveShadow>
              <boxGeometry args={[0.68, 0.64, 0.44]} />
              <meshStandardMaterial color="#c93b38" roughness={0.42} metalness={0.32} />
            </mesh>
            {[0.32, 0.48, 0.64].map((hy, hi) => (
              <mesh key={`handle-${hi}`} position={[0.82, hy, -0.45]}>
                <boxGeometry args={[0.48, 0.025, 0.025]} />
                <meshStandardMaterial color="#d2d8e0" roughness={0.3} metalness={0.8} />
              </mesh>
            ))}
            {/* Industrial oil drum */}
            <mesh position={[-0.96, 0.42, -0.25]} castShadow receiveShadow>
              <cylinderGeometry args={[0.18, 0.18, 0.52, 12]} />
              <meshStandardMaterial color="#b85d3b" roughness={0.55} metalness={0.35} />
            </mesh>
            {/* Overhead industrial bay pendant lamp */}
            <mesh position={[0, 1.72, -0.15]}>
              <cylinderGeometry args={[0.015, 0.015, 0.24, 6]} />
              <meshStandardMaterial color="#384250" roughness={0.5} metalness={0.6} />
            </mesh>
            <mesh position={[0, 1.6, -0.15]}>
              <coneGeometry args={[0.24, 0.16, 12]} />
              <meshStandardMaterial color="#3c4654" roughness={0.46} metalness={0.62} />
            </mesh>
            <mesh position={[0, 1.51, -0.15]}>
              <sphereGeometry args={[0.075, 10, 10]} />
              <meshStandardMaterial color="#fff3c8" emissive="#ffca66" emissiveIntensity={2.2} />
            </mesh>
            <GlowHalo position={[0, 1.35, 0.2]} color="#ffcf70" size={2.8} opacity={0.34} />
          </group>

          {/* Twin AC condenser units echoing the base of the Tripo ATC tower */}
          {[-0.65, -0.15].map((az, ai) => (
            <group key={`ac-${ai}`} position={[2.02, 0.34, az]}>
              <mesh castShadow receiveShadow>
                <boxGeometry args={[0.38, 0.36, 0.4]} />
                <meshStandardMaterial
                  color="#8c8b86"
                  map={metalTex.map}
                  normalMap={metalTex.normalMap}
                  normalScale={NORMAL_055}
                  roughness={0.58}
                  metalness={0.42}
                />
              </mesh>
              <mesh position={[0.195, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
                <circleGeometry args={[0.13, 14]} />
                <meshStandardMaterial color="#2c323b" roughness={0.75} metalness={0.35} />
              </mesh>
            </group>
          ))}

          {/* Side steel roof-access ladder echoing the Tripo ATC tower */}
          <group position={[1.85, 1.12, 0.45]}>
            {[-0.14, 0.14].map((rz) => (
              <mesh key={`rail-${rz}`} position={[0, 0, rz]}>
                <boxGeometry args={[0.03, 1.92, 0.035]} />
                <meshStandardMaterial color="#3a4452" roughness={0.45} metalness={0.62} />
              </mesh>
            ))}
            {[0, 1, 2, 3, 4, 5].map((ri) => (
              <mesh key={`rung-${ri}`} position={[0, -0.75 + ri * 0.3, 0]}>
                <boxGeometry args={[0.025, 0.025, 0.28]} />
                <meshStandardMaterial color="#3a4452" roughness={0.45} metalness={0.62} />
              </mesh>
            ))}
          </group>

          {/* Illuminated 14DAYPILOT aviation hangar fascia signboard + twin gooseneck floodlights */}
          <group>
            {[-0.95, 0.95].map((bx, idx) => (
              <mesh key={`bracket-${idx}`} position={[bx, 2.28, 1.4]}>
                <boxGeometry args={[0.12, 0.22, 0.22]} />
                <meshStandardMaterial color="#3c4654" roughness={0.5} metalness={0.55} />
              </mesh>
            ))}
            <RoundedBox args={[3.04, 0.78, 0.08]} radius={0.024} smoothness={2} position={[0, 2.28, 1.48]} castShadow receiveShadow>
              <meshStandardMaterial
                color="#3c4654"
                map={metalTex.map}
                roughness={0.44}
                metalness={0.62}
              />
            </RoundedBox>
            <RoundedBox args={[2.92, 0.68, 0.1]} radius={0.024} smoothness={2} position={[0, 2.28, 1.5]}>
              <meshStandardMaterial color="#162136" roughness={0.48} metalness={0.28} />
            </RoundedBox>
            <mesh position={[0, 2.28, 1.558]}>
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
            {/* Twin gooseneck floodlight arms above signboard */}
            {[-0.92, 0.92].map((lx, li) => (
              <group key={`goose-${li}`} position={[lx, 2.74, 1.54]}>
                <mesh position={[0, 0, -0.09]} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.022, 0.022, 0.22, 8]} />
                  <meshStandardMaterial color="#384250" roughness={0.45} metalness={0.65} />
                </mesh>
                <mesh position={[0, -0.04, 0.04]} rotation={[0.45, 0, 0]}>
                  <coneGeometry args={[0.08, 0.1, 10]} />
                  <meshStandardMaterial color="#3c4654" roughness={0.45} metalness={0.62} />
                </mesh>
                <mesh position={[0, -0.075, 0.055]}>
                  <sphereGeometry args={[0.038, 8, 8]} />
                  <meshStandardMaterial color="#fff3c4" emissive="#ffe29a" emissiveIntensity={2.0} />
                </mesh>
              </group>
            ))}
          </group>

          {/* Weathered slate-blue corrugated arch roof with steel fascia ribs & exhaust vents */}
          <group position={[0, 2.08, 0]} scale={[1.18, 0.56, 1.06]}>
            <group rotation={[0, Math.PI / 2, 0]}>
              <mesh rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
                <cylinderGeometry args={[1.65, 1.65, 2.86, 28, 1, false, 0, Math.PI]} />
                <meshStandardMaterial
                  color="#6c8eae"
                  map={roofTex.map}
                  normalMap={roofTex.normalMap}
                  normalScale={NORMAL_115}
                  roughnessMap={roofTex.roughnessMap}
                  aoMap={roofTex.aoMap}
                  aoMapIntensity={0.55}
                  roughness={0.48}
                  metalness={0.56}
                  envMapIntensity={1.08}
                  side={THREE.DoubleSide}
                />
              </mesh>
            </group>
          </group>
          {[-1.44, 1.44].map((rz) => (
            <mesh key={`rib-${rz}`} position={[0, 2.08, rz]} scale={[1.18, 0.56, 1.0]}>
              <torusGeometry args={[1.66, 0.045, 8, 28, Math.PI]} />
              <meshStandardMaterial color="#384250" roughness={0.46} metalness={0.62} />
            </mesh>
          ))}
          {[
            [-0.75, 3.04, -0.35],
            [0.65, 3.04, 0.25],
          ].map(([vx, vy, vz], vi) => (
            <group key={`vent-${vi}`} position={[vx, vy, vz]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.14, 0.16, 0.22, 12]} />
                <meshStandardMaterial color="#7b8794" roughness={0.46} metalness={0.58} />
              </mesh>
              <mesh position={[0, 0.14, 0]} castShadow>
                <sphereGeometry args={[0.16, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
                <meshStandardMaterial color="#8c98a6" roughness={0.42} metalness={0.62} />
              </mesh>
            </group>
          ))}

          {/* Small stack of textured wooden cargo crates shifted clear of wider hangar */}
          <RoundedBox args={[0.56, 0.56, 0.56]} radius={0.06} smoothness={3} position={[-2.26, 0.28, 0.58]} castShadow receiveShadow>
            <meshStandardMaterial
              color="#c49464"
              map={woodTex.map}
              normalMap={woodTex.normalMap}
              normalScale={NORMAL_085}
              roughnessMap={woodTex.roughnessMap}
              aoMap={woodTex.aoMap}
              aoMapIntensity={0.55}
              roughness={0.82}
            />
          </RoundedBox>
          <RoundedBox args={[0.56, 0.56, 0.56]} radius={0.06} smoothness={3} position={[-2.26, 0.28, -0.06]} rotation={[0, 0.14, 0]} castShadow receiveShadow>
            <meshStandardMaterial
              color="#b88858"
              map={woodTex.map}
              normalMap={woodTex.normalMap}
              normalScale={NORMAL_085}
              roughnessMap={woodTex.roughnessMap}
              aoMap={woodTex.aoMap}
              aoMapIntensity={0.55}
              roughness={0.82}
            />
          </RoundedBox>
          <RoundedBox args={[0.52, 0.52, 0.52]} radius={0.06} smoothness={3} position={[-2.22, 0.82, 0.26]} rotation={[0, -0.18, 0]} castShadow receiveShadow>
            <meshStandardMaterial
              color="#cfa06e"
              map={woodTex.map}
              normalMap={woodTex.normalMap}
              normalScale={NORMAL_085}
              roughnessMap={woodTex.roughnessMap}
              aoMap={woodTex.aoMap}
              aoMapIntensity={0.55}
              roughness={0.82}
            />
          </RoundedBox>
        </group>

        {/* Real color-graded Tripo ATC control tower harmonized with upgraded hangar */}
        <group position={[1.31, 0, -1.75]} rotation={[0, -0.32, 0]}>
          <ContactShadowDecal position={[0, 0.03, 0]} radius={1.55} opacity={0.4} />
          <group scale={0.94}>
            <Suspense fallback={null}>
              <AtcTowerModel />
            </Suspense>
            {/* Warm amber interior glow emanating from the panoramic observation cab */}
            <GlowHalo position={[0, 4.35, 0.2]} color="#ffd276" size={3.6} opacity={0.36} />
            {/* Blinking red aviation obstruction beacon perched on highest mast tip */}
            <mesh position={[-0.674, 5.65, -0.434]}>
              <sphereGeometry args={[0.09, 10, 10]} />
              <meshStandardMaterial
                ref={towerBeaconMatRef}
                color="#f87171"
                emissive="#ef4444"
                emissiveIntensity={1.8}
              />
            </mesh>
            <sprite
              ref={towerBeaconHaloRef}
              position={[-0.674, 5.65, -0.434]}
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
            {!isMobile && (
              <pointLight position={[0, 4.35, 0.5]} color="#ffd580" intensity={4.8} distance={13} decay={2} />
            )}
          </group>
        </group>

        {/* Micro-props: perimeter fence, wooden bench & geometric yellow taxiway signal */}
        <group position={[4.27, 0, -0.19]} rotation={[0, -0.32, 0]}>
          {[-1.6, -0.8, 0, 0.8, 1.6].map((fx, idx) => (
            <mesh key={idx} position={[fx, 0.52, 0]}>
              <cylinderGeometry args={[0.04, 0.045, 1.05, 6]} />
              <meshStandardMaterial color="#8c96a4" metalness={0.45} roughness={0.45} />
            </mesh>
          ))}
          <mesh position={[0, 0.85, 0]}>
            <boxGeometry args={[3.3, 0.04, 0.04]} />
            <meshStandardMaterial color="#a6b0be" metalness={0.45} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.48, 0]}>
            <boxGeometry args={[3.3, 0.04, 0.04]} />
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
          {/* Rigged young aviator student seated cleanly on wooden bench watching runway */}
          <Suspense fallback={null}>
            <AirfieldStudentModel position={[-0.35, 0.29, 0.62]} rotation={[0, 0.14, 0]} />
          </Suspense>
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
