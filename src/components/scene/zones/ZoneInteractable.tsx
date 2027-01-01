import { useVisits } from '../../../store/useVisits';
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import type { ZoneId } from '../../../data/portfolioData';
import { ZONE_BY_ID } from '../../../data/portfolioData';
import { usePortfolioStore } from '../../../store/usePortfolioStore';
import { playHoverTick, playSoftClick } from '../../../utils/sound';

interface ZoneInteractableProps {
  zoneId: ZoneId;
  radius: number;
  labelY: number;
  children: React.ReactNode;
}

export function ZoneInteractable({ zoneId, radius, labelY, children }: ZoneInteractableProps) {
  const zone = ZONE_BY_ID[zoneId];
  const ringRef = useRef<THREE.Mesh | null>(null);
  const hoveredZone = usePortfolioStore((s) => s.hoveredZone);
  const activeZone = usePortfolioStore((s) => s.activeZone);
  const hasStarted = usePortfolioStore((s) => s.hasStarted);
  const openOverlay = usePortfolioStore((s) => s.openOverlay);
  const visitedZones = useVisits();
  const setHoveredZone = usePortfolioStore((s) => s.setHoveredZone);
  const navigateToZone = usePortfolioStore((s) => s.navigateToZone);
  const openZoneOverlay = usePortfolioStore((s) => s.openZoneOverlay);
  const audioMuted = usePortfolioStore((s) => s.audioMuted);

  const isHovered = hoveredZone === zoneId;
  const isActive = activeZone === zoneId;
  const isExplored =
    (zoneId === 'trading' || zoneId === 'booking' || zoneId === 'pilot') &&
    visitedZones.includes(zoneId);

  useFrame((state) => {
    if (!ringRef.current) return;
    const t = state.clock.elapsedTime;
    const pulse = isHovered ? 1.05 + Math.sin(t * 5) * 0.03 : 1 + Math.sin(t * 2.2) * 0.018;
    ringRef.current.scale.set(pulse, pulse, 1);
    const mat = ringRef.current.material as THREE.MeshStandardMaterial;
    mat.opacity = isHovered ? 0.65 : isActive ? 0.35 : 0.14;
  });

  const handleClick = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    playSoftClick(audioMuted);
    if (!hasStarted) return;
    if (isActive && zone.interactiveOverlay !== 'none') {
      openZoneOverlay(zone.interactiveOverlay);
    } else {
      navigateToZone(zoneId, zone.interactiveOverlay !== 'none');
    }
  };

  return (
    <group
      onPointerOver={(e) => {
        e.stopPropagation();
        if (hasStarted && hoveredZone !== zoneId) {
          playHoverTick(audioMuted);
        }
        setHoveredZone(zoneId);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        if (hoveredZone === zoneId) setHoveredZone(null);
        document.body.style.cursor = 'auto';
      }}
      onClick={handleClick}
    >
      {children}

      {/* Subtle glowing ground selection ring */}
      <mesh
        ref={ringRef}
        position={[0, 0.14, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        raycast={() => null}
      >
        <ringGeometry args={[radius - 0.18, radius, 48]} />
        <meshStandardMaterial
          color={zone.accentColor}
          emissive={zone.accentColor}
          emissiveIntensity={1.6}
          transparent
          opacity={0.18}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Clean HTML floating badge (never baked into 3D textures) */}
      {hasStarted && openOverlay === 'none' && zoneId !== 'arrival' && (
        <Html position={[0, labelY, 0]} center distanceFactor={28} zIndexRange={[10, 0]}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              playSoftClick(audioMuted);
              if (isActive && zone.interactiveOverlay !== 'none') {
                openZoneOverlay(zone.interactiveOverlay);
              } else {
                navigateToZone(zoneId, zone.interactiveOverlay !== 'none');
              }
            }}
            className={`group flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1 text-[11px] font-medium tracking-wide transition-all duration-200 ${
              isHovered || isActive
                ? 'scale-105 border-amber-200/60 bg-[#14172b]/90 text-amber-50 shadow-glow'
                : 'border-white/20 bg-[#111427]/72 text-amber-50/90 hover:border-amber-200/50'
            }`}
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{
                backgroundColor: zone.accentColor,
                boxShadow: `0 0 8px ${zone.accentColor}`,
              }}
            />
            <span>{zone.shortLabel}</span>
            {isExplored && (
              <span className="ml-0.5 rounded-full bg-emerald-400/20 px-1.5 py-0.2 text-[9px] font-semibold text-emerald-300">
                ✓
              </span>
            )}
          </button>
        </Html>
      )}
    </group>
  );
}
