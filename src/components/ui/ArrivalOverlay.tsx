import { ArrowRight, LayoutGrid, Sparkles } from 'lucide-react';
import { SITE_META } from '../../data/portfolioData';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import { playSoftClick } from '../../utils/sound';

export function ArrivalOverlay() {
  const hasStarted = usePortfolioStore((s) => s.hasStarted);
  const mode = usePortfolioStore((s) => s.mode);
  const sceneReady = usePortfolioStore((s) => s.sceneReady);
  const startExploring = usePortfolioStore((s) => s.startExploring);
  const setMode = usePortfolioStore((s) => s.setMode);
  const audioMuted = usePortfolioStore((s) => s.audioMuted);

  if (mode !== '3d' || hasStarted || !sceneReady) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex items-end justify-center p-3 pb-4 lg:items-center lg:justify-start lg:p-12">
      <div className="pointer-events-auto glass-panel-warm w-full max-w-sm rounded-3xl p-4 sm:p-7 lg:max-w-md">
        <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-amber-200/25 bg-amber-300/10 px-2.5 py-0.5 text-[10px] font-medium text-amber-100 sm:mb-3 sm:px-3 sm:py-1 sm:text-[11px]">
          <Sparkles className="h-3 w-3 text-amber-200" />
          <span>Interactive 3D Design Portfolio</span>
        </div>

        <h1 className="font-display text-xl font-bold leading-tight text-amber-50 sm:text-3xl">
          {SITE_META.title}
        </h1>
        <p className="mt-1.5 text-xs font-medium text-amber-200/90 sm:mt-2 sm:text-sm">
          {SITE_META.tagline}
        </p>
        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-amber-50/80 sm:mt-3 sm:line-clamp-none sm:text-sm">
          {SITE_META.greeting}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-2 sm:mt-6 sm:gap-3">
          <button
            type="button"
            onClick={() => {
              playSoftClick(audioMuted);
              startExploring();
            }}
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-amber-200 to-amber-300 px-4 py-2 text-xs font-semibold text-[#181629] shadow-glow transition-transform hover:scale-[1.02] active:scale-[0.98] sm:px-5 sm:py-2.5 sm:text-sm"
          >
            <span>Start Exploring</span>
            <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              playSoftClick(audioMuted);
              setMode('direct');
            }}
            className="inline-flex items-center gap-2 rounded-full border border-amber-100/25 bg-white/5 px-3.5 py-2 text-xs font-medium text-amber-50 transition-colors hover:bg-white/10 sm:px-4 sm:py-2.5 sm:text-sm"
          >
            <LayoutGrid className="h-3.5 w-3.5 text-amber-200 sm:h-4 sm:w-4" />
            <span>View Projects</span>
          </button>
        </div>

        <p className="mt-4 hidden text-[11px] text-amber-50/55 sm:block">{SITE_META.disclaimer}</p>
      </div>
    </div>
  );
}
