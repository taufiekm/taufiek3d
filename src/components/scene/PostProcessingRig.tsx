import React, { Component, useMemo } from 'react';
import * as THREE from 'three';
import {
  Bloom,
  BrightnessContrast,
  EffectComposer,
  HueSaturation,
  N8AO,
  ToneMapping,
  Vignette,
} from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import { isMobileDevice } from '../../utils/device';

class PostFXErrorBoundary extends Component<
  { children: React.ReactNode },
  { failed: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { failed: false };
  }
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(err: unknown) {
    console.warn('Post-processing disabled due to WebGL fallback:', err);
  }
  render() {
    if (this.state.failed) return null;
    return this.props.children;
  }
}

export function PostProcessingRig() {
  const highQuality = usePortfolioStore((s) => s.highQuality);
  const isMobile = useMemo(() => isMobileDevice(), []);

  if (!highQuality) return null;

  return (
    <PostFXErrorBoundary>
      {isMobile ? (
        // Mobile-safe High FX: omit N8AO (tile-GPU stability)
        // while keeping Bloom + Vignette + AgX Filmic ToneMapping
        <EffectComposer
          multisampling={0}
          stencilBuffer={false}
          enableNormalPass={false}
          resolutionScale={0.8}
          frameBufferType={THREE.UnsignedByteType}
        >
          <Bloom
            mipmapBlur
            luminanceThreshold={0.88}
            intensity={0.38}
            radius={0.58}
          />
          <BrightnessContrast brightness={0.01} contrast={0.06} />
          <Vignette eskil={false} offset={0.26} darkness={0.32} />
          <ToneMapping mode={ToneMappingMode.AGX} />
        </EffectComposer>
      ) : (
        <EffectComposer multisampling={0} stencilBuffer={false}>
          {/* Sculptural contact Ambient Occlusion anchoring rocks, hangar & rover */}
          <N8AO
            halfRes
            aoSamples={6}
            denoiseSamples={4}
            aoRadius={1.35}
            intensity={2.1}
            distanceFalloff={0.65}
            color="#180c1a"
          />
          {/* Controlled optical Bloom around golden trails, lamps, cyan holograms, and studio glow */}
          <Bloom
            mipmapBlur
            luminanceThreshold={1.08}
            intensity={0.42}
            radius={0.64}
          />
          {/* Subtle filmic contrast & saturation polish (zero blur) */}
          <BrightnessContrast brightness={0.01} contrast={0.075} />
          <HueSaturation hue={0} saturation={0.06} />
          {/* Subtle miniature vignette framing */}
          <Vignette eskil={false} offset={0.26} darkness={0.34} />
          {/* True AgX tone mapping inside the EffectComposer pipeline */}
          <ToneMapping mode={ToneMappingMode.AGX} />
        </EffectComposer>
      )}
    </PostFXErrorBoundary>
  );
}
