import { useVisits } from '../../store/useVisits';
import { ArrowRight, CheckCircle2, Compass, Sparkles, X } from 'lucide-react';
import { CONNECTING_DOTS, type ProjectId } from '../../data/portfolioData';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import { playSoftClick } from '../../utils/sound';

export function ObservatoryOverlay() {
  const openOverlay = usePortfolioStore((s) => s.openOverlay);
  const closeOverlays = usePortfolioStore((s) => s.closeOverlays);
  const visitedZones = useVisits();
  const mode = usePortfolioStore((s) => s.mode);
  const navigateToZone = usePortfolioStore((s) => s.navigateToZone);
  const openZoneOverlay = usePortfolioStore((s) => s.openZoneOverlay);
  const audioMuted = usePortfolioStore((s) => s.audioMuted);

  if (openOverlay !== 'observatory') return null;

  const unvisited: ProjectId[] = (['trading', 'booking', 'pilot'] as ProjectId[]).filter(
    (id) => !visitedZones.includes(id)
  );

  const jumpTo = (zone: ProjectId | 'studio') => {
    playSoftClick(audioMuted);
    if (mode === '3d') {
      navigateToZone(zone, true);
    } else {
      openZoneOverlay(zone);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#070a18]/55 p-3 pt-16 backdrop-blur-sm sm:p-6 sm:pt-20"
      onClick={closeOverlays}
    >
      <div
        className="glass-panel-warm custom-scroll max-h-[86vh] w-full max-w-4xl overflow-y-auto rounded-3xl p-6 sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/30 bg-amber-300/10 px-3 py-1 text-[11px] font-medium text-amber-100">
              <Compass className="h-3.5 w-3.5 text-amber-200" />
              <span>Scene 06 · Constellation Observatory</span>
            </div>
            <h2 className="mt-2 font-display text-2xl font-bold text-amber-50 sm:text-3xl">
              Connecting the Dots
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-amber-50/75 sm:text-sm">
              Different industries, different constraints—yet the same core design belief connects them all.
            </p>
          </div>
          <button
            type="button"
            onClick={closeOverlays}
            className="rounded-full p-1.5 text-amber-50/70 hover:bg-white/10 hover:text-amber-50"
            aria-label="Close observatory overlay"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Three unifying principles side by side */}
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
          {CONNECTING_DOTS.map((item) => {
            const explored = visitedZones.includes(item.projectId);
            return (
              <div
                key={item.projectId}
                className="flex flex-col justify-between rounded-2xl border border-white/12 bg-white/[0.04] p-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-xs font-semibold text-amber-50">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{
                          backgroundColor: item.accentColor,
                          boxShadow: `0 0 10px ${item.accentColor}`,
                        }}
                      />
                      {item.label}
                    </span>
                    {explored && (
                      <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                    )}
                  </div>

                  <div className="mt-3 text-[11px] uppercase tracking-wider text-amber-50/55">
                    Challenge
                  </div>
                  <div className="text-xs font-medium text-amber-100/90">{item.challenge}</div>

                  <div className="mt-3 text-[11px] uppercase tracking-wider text-amber-50/55">
                    Core Principle
                  </div>
                  <div
                    className="font-display text-2xl font-bold"
                    style={{ color: item.accentColor }}
                  >
                    {item.principle}
                  </div>

                  <p className="mt-2 text-xs leading-relaxed text-amber-50/75">{item.summary}</p>
                </div>

                <button
                  type="button"
                  onClick={() => jumpTo(item.projectId)}
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-amber-200 hover:text-amber-100"
                >
                  <span>{explored ? 'Revisit Project' : 'Explore Project'}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>

        {/* Concluding actions */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5">
          <div className="flex flex-wrap items-center gap-2">
            {unvisited.length > 0 && (
              <button
                type="button"
                onClick={() => jumpTo(unvisited[0])}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-4 py-2 text-xs font-medium text-amber-50 hover:bg-white/10"
              >
                <span>Explore Remaining Projects ({unvisited.length})</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => jumpTo('trading')}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.03] px-4 py-2 text-xs font-medium text-amber-50/85 hover:bg-white/10"
            >
              <span>Revisit a Project</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => jumpTo('studio')}
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-amber-200 to-amber-300 px-5 py-2.5 text-xs font-semibold text-[#171628] shadow-glow transition-transform hover:scale-[1.02]"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Meet the Designer</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
