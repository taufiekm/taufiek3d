import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  getContactShadowTexture,
  getGlowSpriteTexture,
  getRockyTrailTextures,
} from '../../utils/proceduralTextures';

interface GlowHaloProps {
  position: [number, number, number];
  color: string;
  size?: number;
  opacity?: number;
  pulse?: boolean;
  pulseSpeed?: number;
}

export function GlowHalo({
  position,
  color,
  size = 2.4,
  opacity = 0.55,
  pulse = true,
  pulseSpeed = 2.2,
}: GlowHaloProps) {
  const spriteRef = useRef<THREE.Sprite | null>(null);
  const map = useMemo(() => getGlowSpriteTexture(), []);
  const phase = useMemo(
    () => (position[0] * 1.3 + position[2] * 0.9) % (Math.PI * 2),
    [position]
  );

  useFrame((state) => {
    if (!spriteRef.current || !pulse) return;
    const t = state.clock.elapsedTime;
    const factor = 1 + Math.sin(t * pulseSpeed + phase) * 0.09;
    spriteRef.current.scale.set(size * factor, size * factor, 1);
    spriteRef.current.material.opacity = opacity * 0.62 * (0.9 + Math.sin(t * pulseSpeed + phase) * 0.12);
  });

  return (
    <sprite ref={spriteRef} position={position} scale={[size, size, 1]} raycast={() => null}>
      <spriteMaterial
        map={map}
        color={color}
        transparent
        opacity={opacity * 0.62}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </sprite>
  );
}

interface LightPoolProps {
  position: [number, number, number];
  color: string;
  radius?: number;
  opacity?: number;
}

export function LightPool({
  position,
  color,
  radius = 3.2,
  opacity = 0.34,
}: LightPoolProps) {
  const map = useMemo(() => getGlowSpriteTexture(), []);

  return (
    <mesh
      position={position}
      rotation={[-Math.PI / 2, 0, 0]}
      raycast={() => null}
    >
      <planeGeometry args={[radius * 2, radius * 2]} />
      <meshBasicMaterial
        map={map}
        color={color}
        transparent
        opacity={opacity}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </mesh>
  );
}

interface ContactShadowDecalProps {
  position: [number, number, number];
  radius?: number;
  radiusX?: number;
  radiusZ?: number;
  opacity?: number;
  rotation?: [number, number, number];
}

export function ContactShadowDecal({
  position,
  radius = 2.0,
  radiusX,
  radiusZ,
  opacity = 0.36,
  rotation = [0, 0, 0],
}: ContactShadowDecalProps) {
  const map = useMemo(() => getContactShadowTexture(), []);
  const rx = radiusX ?? radius;
  const rz = radiusZ ?? radius;

  return (
    <group position={position} rotation={rotation}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
        <planeGeometry args={[rx * 2, rz * 2]} />
        <meshBasicMaterial
          map={map}
          transparent
          opacity={opacity}
          depthWrite={false}
          polygonOffset
          polygonOffsetFactor={-2}
          polygonOffsetUnits={-2}
        />
      </mesh>
    </group>
  );
}

interface GroundingDustSkirtProps {
  position: [number, number, number];
  radius?: number;
  innerRadius?: number;
  radiusX?: number;
  radiusZ?: number;
  opacity?: number;
  rotation?: [number, number, number];
}

// Subtle feathered annular Mars-soil collar matching PlazaGround & AirfieldGround
export function GroundingDustSkirt({
  position,
  radius = 2.4,
  innerRadius,
  radiusX,
  radiusZ,
  opacity = 0.85,
  rotation = [0, 0, 0],
}: GroundingDustSkirtProps) {
  const rockyMap = useMemo(() => getRockyTrailTextures().map, []);
  const rx = radiusX ?? radius;
  const rz = radiusZ ?? radius;

  const geometry = useMemo(() => {
    const rings = 8;
    const sectors = 48;
    const innerRatio = innerRadius
      ? THREE.MathUtils.clamp(innerRadius / Math.max(rx, rz, 0.01), 0.35, 0.9)
      : 0.68;
    const positions: number[] = [];
    const colors: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    for (let i = 0; i < rings; i++) {
      const t = i / (rings - 1);
      const frac = innerRatio + (1 - innerRatio) * t;
      for (let j = 0; j < sectors; j++) {
        const a = (Math.PI * 2 * j) / sectors;
        const x = rx * frac * Math.cos(a);
        const z = rz * frac * Math.sin(a);
        const macro =
          0.5 +
          0.23 * Math.sin(2.1 * x + 0.85 * z) +
          0.17 * Math.sin(2.8 * z - 1.2 * x) +
          0.1 * Math.cos(4.5 * x + 3.1 * z);
        const grain = Math.sin(11 * x + 4 * z) * Math.sin(16 * z - 6 * x);
        const edge = Math.exp(-t * (3.2 - 1.3 * macro));
        const y = (0.014 + 0.032 * macro + 0.006 * grain) * edge;
        const shade = 1 - 0.58 * edge;
        const light = Math.max(0.12, shade) * (0.34 + 0.26 * macro + 0.03 * grain);
        const innerFade = 0.72 + 0.28 * THREE.MathUtils.smoothstep(t, 0.0, 0.08);
        const outerFade = 1 - THREE.MathUtils.smoothstep(t, 0.06, 1.0);
        const alpha = THREE.MathUtils.clamp(
          (0.2 + 0.18 * macro + 0.22 * edge + 0.03 * grain) * outerFade * innerFade * opacity,
          0,
          1
        );

        positions.push(x, y, z);
        colors.push(light, light * (0.65 + 0.12 * macro), light * 0.55, alpha);
        uvs.push(0.095 * x + 0.064 * z, 0.095 * z - 0.064 * x);

        if (i > 0) {
          const b = i * sectors + j;
          const c = i * sectors + ((j + 1) % sectors);
          indices.push(b - sectors, c - sectors, b, c - sectors, c, b);
        }
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }, [innerRadius, opacity, rx, rz]);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  return (
    <group position={position} rotation={rotation}>
      <mesh geometry={geometry} receiveShadow raycast={() => null}>
        <meshStandardMaterial
          vertexColors
          transparent
          depthWrite={false}
          map={rockyMap}
          roughness={1}
          metalness={0}
          envMapIntensity={0.32}
          polygonOffset
          polygonOffsetFactor={-1}
          polygonOffsetUnits={-1}
        />
      </mesh>
    </group>
  );
}
