import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  getContactShadowTexture,
  getGlowSpriteTexture,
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
