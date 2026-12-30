import React, { Component, useMemo } from 'react';
import * as THREE from 'three';
import {
  Bloom,
  EffectComposer,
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
        // while keeping Bloom + Vignette + ACES Filmic ToneMapping
        <EffectComposer
          multisampling={0}
          stencilBuffer={false}
          enableNormalPass={false}
          resolutionScale={0.8}
          frameBufferType={THREE.UnsignedByteType}
        >
          <Bloom
            mipmapBlur
            luminanceThreshold={0.84}
            intensity={0.42}
            radius={0.62}
          />
          <Vignette eskil={false} offset={0.24} darkness={0.32} />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        </EffectComposer>
      ) : (
        <EffectComposer multisampling={4} stencilBuffer={false}>
          {/* Soft lavender-indigo Ambient Occlusion matching claymation shadow bounce */}
          <N8AO
            halfRes
            aoRadius={2.4}
            intensity={1.75}
            distanceFalloff={0.85}
            color="#2e1c47"
          />
          {/* Genuine optical Bloom around golden trails, lamps, cyan holograms, and studio glow */}
          <Bloom
            mipmapBlur
            luminanceThreshold={1.06}
            intensity={0.46}
            radius={0.68}
          />
          {/* Subtle miniature vignette framing */}
          <Vignette eskil={false} offset={0.24} darkness={0.32} />
          {/* True ACES Filmic tone mapping inside the EffectComposer pipeline */}
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        </EffectComposer>
      )}
    </PostFXErrorBoundary>
  );
}
