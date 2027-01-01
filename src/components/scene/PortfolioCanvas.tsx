import { Phoenix } from "./Phoenix";
import { Suspense } from "react";
import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { useProgress } from '@react-three/drei';
import * as THREE from 'three';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import { isMobileDevice } from '../../utils/device';
import { LightingAndSky } from './LightingAndSky';
import { FloatingIsland } from './FloatingIsland';
import { UfoRover } from './UfoRover';
import { RoamingNpcs } from './RoamingNpcs';
import { CameraRig } from './CameraRig';
import { PostProcessingRig } from './PostProcessingRig';
import { LandingPadZone } from './zones/LandingPadZone';
import { CompassPlazaZone } from './zones/CompassPlazaZone';
import { TradingOutpostZone } from './zones/TradingOutpostZone';
import { BookingPavilionZone } from './zones/BookingPavilionZone';
import { AirfieldZone } from './zones/AirfieldZone';
import { ObservatoryZone } from './zones/ObservatoryZone';
import { DesignerStudioZone } from './zones/DesignerStudioZone';

function SceneReadyNotifier() {
  const framesRef = useRef(0);
  const doneRef = useRef(false);
  const idleRef = useRef(0);

  useFrame((_, rawDelta) => {
    if (doneRef.current) return;
    const { active } = useProgress.getState();
    idleRef.current += Math.min(rawDelta, 0.1);
    if (!active || idleRef.current > 8.5) {
      framesRef.current += 1;
      if (framesRef.current >= 4) {
        doneRef.current = true;
        usePortfolioStore.getState().setSceneReady(true);
      }
    }
  });

  return null;
}

export function PortfolioCanvas() {
  const roverRef = useRef<THREE.Group | null>(null);
  const setWebglFailed = usePortfolioStore((s) => s.setWebglFailed);
  const canvasElRef = useRef<HTMLCanvasElement | null>(null);
  const isMobile = useMemo(() => isMobileDevice(), []);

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
    <div
      className="fixed inset-0 h-full w-full touch-none bg-[#090c1d]"
      style={{ isolation: 'isolate', transform: 'translateZ(0)' }}
    >
      <Canvas
        shadows
        dpr={isMobile ? [1, 1.25] : [1, 1.5]}
        camera={{ position: [3.2, 4.1, 33.6], fov: 44, near: 0.6, far: 260 }}
        gl={{
          antialias: !isMobile,
          alpha: false,
          stencil: false,
          depth: true,
          toneMapping: THREE.AgXToneMapping,
          toneMappingExposure: 1.04,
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
        <Suspense fallback={null}><Phoenix /></Suspense>
        <ObservatoryZone />
        <DesignerStudioZone />

        {/* Hero Mini UFO Rover + Character */}
        <UfoRover roverRef={roverRef} />

        {/* Playful Rigged Roaming NPCs (runs & occasionally flies between zones) */}
        <RoamingNpcs roverRef={roverRef} />

        {/* Smooth Damped Arrival / Follow / Showcase Camera */}
        <CameraRig roverRef={roverRef} />

        {/* Phase 1 Post-Processing: High FX (mobile-safe Bloom + Vignette, desktop adds N8AO) */}
        <PostProcessingRig />

        {/* Marks scene ready after assets finish & initial frames compile */}
        <SceneReadyNotifier />
      </Canvas>
    </div>
  );
}
