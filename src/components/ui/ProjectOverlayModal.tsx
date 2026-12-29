import { useState } from 'react';
import { BookOpen, CheckCircle2, Compass, FileText, Sparkles, X } from 'lucide-react';
import { PROJECTS, type ProjectId } from '../../data/portfolioData';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import { playSoftClick } from '../../utils/sound';
import { TradingDemo } from './demos/TradingDemo';
import { BookingDemo } from './demos/BookingDemo';
import { PilotLearningDemo } from './demos/PilotLearningDemo';

export function ProjectOverlayModal() {
  const openOverlay = usePortfolioStore((s) => s.openOverlay);
  const closeOverlays = usePortfolioStore((s) => s.closeOverlays);
  const openCaseStudy = usePortfolioStore((s) => s.openCaseStudy);
  const navigateToZone = usePortfolioStore((s) => s.navigateToZone);
  const mode = usePortfolioStore((s) => s.mode);
  const openZoneOverlay = usePortfolioStore((s) => s.openZoneOverlay);
  const audioMuted = usePortfolioStore((s) => s.audioMuted);

  const [activeTab, setActiveTab] = useState<'demo' | 'insight'>('demo');

  const isProject =
    openOverlay === 'trading' || openOverlay === 'booking' || openOverlay === 'pilot';
  if (!isProject) return null;

  const projectId = openOverlay as ProjectId;
  const project = PROJECTS[projectId];

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#070a18]/55 p-3 pt-16 backdrop-blur-sm sm:p-6 sm:pt-20"
      onClick={closeOverlays}
    >
      <div
        className="glass-panel-warm custom-scroll max-h-[86vh] w-full max-w-3xl overflow-y-auto rounded-3xl p-5 sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium">
              <span
                className="rounded-full px-2.5 py-0.5 font-semibold text-[#111525]"
                style={{ backgroundColor: project.accentColor }}
              >
                {project.number} · {project.zoneName}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/15 px-2 py-0.5 text-emerald-300">
                <CheckCircle2 className="h-3 w-3" />
                Logged in Journal
              </span>
            </div>
            <h2 className="mt-2 font-display text-2xl font-bold text-amber-50">
              {project.title}
            </h2>
            <p className="text-xs text-amber-100/75">
              {project.productName} · Theme: <em>{project.theme}</em>
            </p>
          </div>
          <button
            type="button"
            onClick={closeOverlays}
            className="rounded-full p-1.5 text-amber-50/70 hover:bg-white/10 hover:text-amber-50"
            aria-label="Close project overlay"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                playSoftClick(audioMuted);
                setActiveTab('demo');
              }}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                activeTab === 'demo'
                  ? 'bg-amber-200 text-[#171628]'
                  : 'bg-white/5 text-amber-50/80 hover:bg-white/10'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Interactive Demo</span>
            </button>
            <button
              type="button"
              onClick={() => {
                playSoftClick(audioMuted);
                setActiveTab('insight');
              }}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                activeTab === 'insight'
                  ? 'bg-amber-200 text-[#171628]'
                  : 'bg-white/5 text-amber-50/80 hover:bg-white/10'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>Design Insight</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              playSoftClick(audioMuted);
              openCaseStudy(projectId);
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/35 bg-amber-300/10 px-3.5 py-1.5 text-xs font-medium text-amber-100 hover:bg-amber-300/20"
          >
            <FileText className="h-3.5 w-3.5" />
            <span>Read Full Case Study</span>
          </button>
        </div>

        {/* Body */}
        <div className="mt-5">
          {activeTab === 'demo' ? (
            <>
              {projectId === 'trading' && (
                <TradingDemo onCompleteOrSkip={() => setActiveTab('insight')} />
              )}
              {projectId === 'booking' && (
                <BookingDemo onCompleteOrSkip={() => setActiveTab('insight')} />
              )}
              {projectId === 'pilot' && (
                <PilotLearningDemo onCompleteOrSkip={() => setActiveTab('insight')} />
              )}
            </>
          ) : (
            <div className="space-y-4">
              <div className="rounded-2xl border border-amber-200/25 bg-amber-300/[0.07] p-5">
                <div className="text-[11px] font-medium uppercase tracking-wider text-amber-200">
                  Journal Insight · {project.title}
                </div>
                <blockquote className="mt-2 font-display text-xl font-bold text-amber-50">
                  “{project.insightQuote}”
                </blockquote>
                <p className="mt-2 text-xs leading-relaxed text-amber-50/80">
                  {project.insightSummary}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {project.decisions.map((d, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl border border-white/10 bg-white/[0.04] p-3.5"
                  >
                    <div className="text-xs font-semibold text-amber-50">{d.title}</div>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-amber-50/70">
                      {d.rationale}
                    </p>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => openCaseStudy(projectId)}
                  className="rounded-full bg-amber-200 px-4 py-2 text-xs font-semibold text-[#171628]"
                >
                  Open Full Case Study
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playSoftClick(audioMuted);
                    if (mode === '3d') {
                      navigateToZone('observatory', true);
                    } else {
                      openZoneOverlay('observatory');
                    }
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-200 hover:text-amber-100"
                >
                  <Compass className="h-3.5 w-3.5" />
                  <span>Connect the Dots →</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
