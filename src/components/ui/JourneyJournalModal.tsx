import { ArrowRight, BookOpen, CheckCircle2, Circle, Compass, X } from 'lucide-react';
import { JOURNAL_COPY, PROJECTS, type ProjectId } from '../../data/portfolioData';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import { playSoftClick } from '../../utils/sound';

const PROJECT_ORDER: ProjectId[] = ['trading', 'booking', 'pilot'];

export function JourneyJournalModal() {
  const journalOpen = usePortfolioStore((s) => s.journalOpen);
  const toggleJournal = usePortfolioStore((s) => s.toggleJournal);
  const exploredProjects = usePortfolioStore((s) => s.exploredProjects);
  const mode = usePortfolioStore((s) => s.mode);
  const openZoneOverlay = usePortfolioStore((s) => s.openZoneOverlay);
  const navigateToZone = usePortfolioStore((s) => s.navigateToZone);
  const audioMuted = usePortfolioStore((s) => s.audioMuted);

  if (!journalOpen) return null;

  const count = exploredProjects.length;
  const stateMessage =
    count === 0
      ? JOURNAL_COPY.empty
      : count < 3
      ? JOURNAL_COPY.partial
      : JOURNAL_COPY.completed;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      onClick={() => toggleJournal(false)}
    >
      <div
        className="glass-panel-warm w-full max-w-lg rounded-3xl p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-amber-200">
              <BookOpen className="h-3.5 w-3.5" />
              <span>Journey Journal · {count}/3 Explored</span>
            </div>
            <h2 className="mt-1 font-display text-xl font-bold text-amber-50">
              Field Notes & Insights
            </h2>
          </div>
          <button
            type="button"
            onClick={() => toggleJournal(false)}
            className="rounded-full p-1.5 text-amber-50/70 hover:bg-white/10 hover:text-amber-50"
            aria-label="Close journal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Progress bar */}
        <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-amber-300 via-cyan-300 to-emerald-300 transition-all duration-500"
            style={{ width: `${(count / 3) * 100}%` }}
          />
        </div>

        <p className="mt-3 text-xs leading-relaxed text-amber-50/75">{stateMessage}</p>

        <div className="mt-5 space-y-2.5">
          {PROJECT_ORDER.map((id) => {
            const p = PROJECTS[id];
            const isExplored = exploredProjects.includes(id);
            return (
              <div
                key={id}
                className={`rounded-2xl border p-3.5 transition-colors ${
                  isExplored
                    ? 'border-emerald-300/25 bg-emerald-300/[0.06]'
                    : 'border-white/10 bg-white/[0.03]'
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    {isExplored ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" />
                    ) : (
                      <Circle className="h-4 w-4 shrink-0 text-amber-50/35" />
                    )}
                    <div>
                      <div className="text-sm font-semibold text-amber-50">{p.title}</div>
                      <div className="text-[11px] text-amber-50/60">
                        {p.zoneName} · {isExplored ? 'Explored' : 'Not visited yet'}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      playSoftClick(audioMuted);
                      toggleJournal(false);
                      if (mode === '3d') {
                        navigateToZone(id, true);
                      } else {
                        openZoneOverlay(id);
                      }
                    }}
                    className="inline-flex items-center gap-1 rounded-full border border-amber-200/25 bg-white/5 px-3 py-1 text-[11px] font-medium text-amber-100 hover:bg-white/10"
                  >
                    <span>{isExplored ? 'Revisit' : 'Visit'}</span>
                    <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
                {isExplored && (
                  <p className="mt-2 border-l-2 border-amber-200/40 pl-2.5 text-xs italic text-amber-100/85">
                    “{p.insightQuote}”
                  </p>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-4">
          <button
            type="button"
            onClick={() => {
              playSoftClick(audioMuted);
              toggleJournal(false);
              if (mode === '3d') {
                navigateToZone('observatory', true);
              } else {
                openZoneOverlay('observatory');
              }
            }}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-200 hover:text-amber-100"
          >
            <Compass className="h-3.5 w-3.5" />
            <span>Connecting the Dots (Observatory)</span>
          </button>
          <span className="text-[10px] text-amber-50/50">Progress never locks any content</span>
        </div>
      </div>
    </div>
  );
}
