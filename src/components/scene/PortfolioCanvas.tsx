import { useEffect, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import { LightingAndSky } from './LightingAndSky';
import { FloatingIsland } from './FloatingIsland';
import { UfoRover } from './UfoRover';
import { CameraRig } from './CameraRig';
import { PostProcessingRig } from './PostProcessingRig';
import { LandingPadZone } from './zones/LandingPadZone';
import { CompassPlazaZone } from './zones/CompassPlazaZone';
import { TradingOutpostZone } from './zones/TradingOutpostZone';
import { BookingPavilionZone } from './zones/BookingPavilionZone';
import { AirfieldZone } from './zones/AirfieldZone';
import { ObservatoryZone } from './zones/ObservatoryZone';
import { DesignerStudioZone } from './zones/DesignerStudioZone';

export function PortfolioCanvas() {
  const roverRef = useRef<THREE.Group | null>(null);
  const setWebglFailed = usePortfolioStore((s) => s.setWebglFailed);
  const canvasElRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const el = canvasElRef.current;
    if (!el) return;
    const handleLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
    };
    el.addEventListener('webglcontextlost', handleLost);
    return () => el.removeEventListener('webglcontextlost', handleLost);
  }, [setWebglFailed]);

  return (
    <div className="fixed inset-0 h-full w-full touch-none">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [3.2, 4.1, 33.6], fov: 44, near: 0.25, far: 320 }}
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.06,
          powerPreference: 'high-performance',
        }}
        onCreated={({ gl }) => {
          canvasElRef.current = gl.domElement;
        }}
      >
        <LightingAndSky />
        <FloatingIsland />

        {/* All 7 Storyboard Zones */}
        <LandingPadZone />
        <CompassPlazaZone />
        <TradingOutpostZone />
        <BookingPavilionZone />
        <AirfieldZone />
        <ObservatoryZone />
        <DesignerStudioZone />

        {/* Hero Mini UFO Rover + Character */}
        <UfoRover roverRef={roverRef} />

        {/* Smooth Damped Arrival / Follow / Showcase Camera */}
        <CameraRig roverRef={roverRef} />

        {/* Phase 1 Post-Processing: N8AO + Real Bloom + Vignette */}
        <PostProcessingRig />
      </Canvas>
    </div>
  );
}
