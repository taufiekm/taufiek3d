import React, { Component } from 'react';
import { Bloom, EffectComposer, N8AO, Vignette } from '@react-three/postprocessing';
import { usePortfolioStore } from '../../store/usePortfolioStore';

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

  if (!highQuality) return null;

  return (
    <PostFXErrorBoundary>
      <EffectComposer multisampling={0}>
        {/* Soft lavender-indigo Ambient Occlusion matching claymation shadow bounce */}
        <N8AO
          halfRes
          aoRadius={2.4}
          intensity={1.75}
          distanceFalloff={0.85}
          color="#2e1c47"
        />
        {/* Genuine optical Bloom around golden trails, lamps, cyan crystals, and studio glow */}
        <Bloom
          mipmapBlur
          luminanceThreshold={1.06}
          intensity={0.48}
          radius={0.68}
        />
        {/* Subtle miniature tilt-shift vignette framing */}
        <Vignette eskil={false} offset={0.24} darkness={0.34} />
      </EffectComposer>
    </PostFXErrorBoundary>
  );
}
