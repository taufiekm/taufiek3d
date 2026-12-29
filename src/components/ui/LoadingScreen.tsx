import { useEffect, useState } from 'react';
import { useProgress } from '@react-three/drei';
import { Layers } from 'lucide-react';
import { DESIGNER_PROFILE, SITE_META } from '../../data/portfolioData';
import { usePortfolioStore } from '../../store/usePortfolioStore';

export function LoadingScreen() {
  const mode = usePortfolioStore((s) => s.mode);
  const webglFailed = usePortfolioStore((s) => s.webglFailed);
  const sceneReady = usePortfolioStore((s) => s.sceneReady);
  const setSceneReady = usePortfolioStore((s) => s.setSceneReady);
  const setMode = usePortfolioStore((s) => s.setMode);

  const { active, progress } = useProgress();
  const [displayProgress, setDisplayProgress] = useState(6);
  const [fadingOut, setFadingOut] = useState(false);
  const [unmounted, setUnmounted] = useState(false);

  // Safety timeout so slow mobile networks can never trap the user on the loader
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSceneReady(true);
    }, 12000);
    return () => window.clearTimeout(timer);
  }, [setSceneReady]);

  // Smooth monotonically increasing progress tied to real download + shader warmup
  useEffect(() => {
    if (unmounted) return;
    const interval = window.setInterval(() => {
      setDisplayProgress((prev) => {
        let target = prev;
        if (sceneReady) {
          target = 100;
        } else if (!active) {
          target = 95;
        } else {
          // Map real asset progress smoothly into [18..86]
          target = Math.max(18, Math.min(86, progress * 0.86));
        }
        if (prev >= target) return prev;
        const step = sceneReady ? Math.max(3.5, (target - prev) * 0.35) : Math.max(0.6, (target - prev) * 0.14);
        return Math.min(target, prev + step);
      });
    }, 45);
    return () => window.clearInterval(interval);
  }, [active, progress, sceneReady, unmounted]);

  // Fade out gracefully once sceneReady and progress bar finishes
  useEffect(() => {
    if (!sceneReady || displayProgress < 99.5 || fadingOut) return;
    const t1 = window.setTimeout(() => setFadingOut(true), 280);
    return () => window.clearTimeout(t1);
  }, [sceneReady, displayProgress, fadingOut]);

  useEffect(() => {
    if (!fadingOut) return;
    const t2 = window.setTimeout(() => setUnmounted(true), 520);
    return () => window.clearTimeout(t2);
  }, [fadingOut]);

  if (mode !== '3d' || webglFailed || unmounted) return null;

  const pct = Math.round(displayProgress);
  const statusLabel = sceneReady
    ? 'Ready for takeoff!'
    : !active
    ? 'Warming up 3D lighting & High FX...'
    : 'Loading floating island & 3D assets...';

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#090c1d] px-6 transition-opacity duration-500 ${
        fadingOut ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
      role="status"
      aria-live="polite"
      aria-label={`Loading 3D portfolio ${pct}%`}
    >
      {/* Subtle cosmic radial ambient glow */}
      <div
        className="pointer-events-none absolute h-[420px] w-[420px] rounded-full opacity-35 blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(56,232,255,0.28) 0%, rgba(139,92,246,0.22) 48%, rgba(9,12,29,0) 75%)',
        }}
      />

      {/* Animated miniature floating planet & orbiting ring emblem */}
      <div className="relative mb-7 flex h-28 w-28 items-center justify-center">
        <div
          className="absolute inset-0 rounded-full border border-cyan-300/35"
          style={{
            transform: 'rotateX(68deg) rotateZ(-18deg)',
            boxShadow: '0 0 24px rgba(56, 232, 255, 0.25)',
          }}
        />
        <div
          className="absolute inset-2 animate-spin rounded-full border-t-2 border-amber-200/80"
          style={{ animationDuration: '2.6s' }}
        />
        <div
          className="relative h-14 w-14 rounded-full shadow-[0_0_32px_rgba(255,196,120,0.45)]"
          style={{
            background:
              'radial-gradient(circle at 32% 30%, #ffd8a8 0%, #e08a66 48%, #7b4b7a 100%)',
          }}
        >
          <div className="absolute left-3 top-3 h-2.5 w-2.5 rounded-full bg-amber-100/70 blur-[1px]" />
          <div className="absolute bottom-3.5 right-3 h-2 w-2 rounded-full bg-cyan-200/60" />
        </div>
      </div>

      {/* Title */}
      <div className="relative text-center">
        <h2 className="font-display text-xl font-bold tracking-wide text-amber-50 sm:text-2xl">
          {DESIGNER_PROFILE.name}
        </h2>
        <p className="mt-1 text-xs font-medium tracking-wide text-amber-200/80">
          {SITE_META.title}
        </p>
      </div>

      {/* Progress bar */}
      <div className="relative mt-7 w-full max-w-xs">
        <div className="h-2 w-full overflow-hidden rounded-full border border-white/10 bg-white/[0.06]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-amber-300 via-amber-200 to-cyan-300 transition-[width] duration-150 ease-out"
            style={{
              width: `${pct}%`,
              boxShadow: '0 0 14px rgba(251, 191, 36, 0.45)',
            }}
          />
        </div>
        <div className="mt-2.5 flex items-center justify-between text-[11px]">
          <span className="text-amber-50/70">{statusLabel}</span>
          <span className="font-mono font-semibold text-amber-200">{pct}%</span>
        </div>
      </div>

      {/* Fallback shortcut for slow connections */}
      <button
        type="button"
        onClick={() => setMode('direct')}
        className="relative mt-8 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-4 py-2 text-[11px] font-medium text-amber-50/75 transition-colors hover:border-amber-200/40 hover:bg-white/[0.09] hover:text-amber-50"
      >
        <Layers className="h-3.5 w-3.5 text-amber-200" />
        <span>Skip to Direct Portfolio →</span>
      </button>
    </div>
  );
}
