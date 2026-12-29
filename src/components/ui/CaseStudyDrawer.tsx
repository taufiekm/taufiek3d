import { ArrowLeft, Calendar, CheckCircle2, Layers, Lightbulb, Target, Users, X } from 'lucide-react';
import { PROJECTS, type ProjectId } from '../../data/portfolioData';
import { usePortfolioStore } from '../../store/usePortfolioStore';

function SchematicPreview({ projectId }: { projectId: ProjectId }) {
  if (projectId === 'trading') {
    return (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-cyan-300/20 bg-[#0b1326] p-3">
          <div className="mb-2 flex items-center justify-between text-[10px] text-cyan-200">
            <span>Status Overview</span>
            <span className="h-2 w-2 rounded-full bg-emerald-300" />
          </div>
          <div className="h-2 w-16 rounded bg-white/25" />
          <div className="mt-2 h-5 w-24 rounded-md bg-cyan-300/25" />
          <div className="mt-3 flex gap-1.5">
            <div className="h-1.5 flex-1 rounded bg-white/15" />
            <div className="h-1.5 flex-1 rounded bg-white/10" />
          </div>
        </div>
        <div className="rounded-xl border border-cyan-300/20 bg-[#0b1326] p-3">
          <div className="mb-1.5 flex items-center justify-between text-[10px] text-cyan-200">
            <span>Signal Hierarchy</span>
            <span className="rounded-full bg-emerald-400/20 px-1.5 py-0.5 text-[9px] text-emerald-300">
              Constructive
            </span>
          </div>
          <svg viewBox="0 0 100 40" className="h-10 w-full">
            <polyline
              fill="none"
              stroke="#38e8ff"
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              points="4,34 18,28 32,30 48,20 64,22 80,12 96,8"
            />
          </svg>
          <div className="mt-1.5 h-1.5 w-20 rounded bg-white/20" />
        </div>
        <div className="rounded-xl border border-amber-200/25 bg-[#0b1326] p-3">
          <div className="mb-2 text-[10px] text-amber-200">Calm Review Step</div>
          <div className="space-y-1.5">
            <div className="h-2 w-full rounded bg-white/15" />
            <div className="h-2 w-4/5 rounded bg-white/12" />
          </div>
          <div className="mt-3 rounded-lg bg-cyan-300/90 py-1 text-center text-[9px] font-bold text-[#0e1726]">
            Confirm Summary
          </div>
        </div>
      </div>
    );
  }

  if (projectId === 'booking') {
    return (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-sky-300/20 bg-[#0b1326] p-3">
          <div className="mb-2 text-[10px] text-sky-200">1. Service Picker</div>
          <div className="space-y-1.5">
            <div className="rounded-lg border border-sky-300/45 bg-sky-300/15 p-1.5">
              <div className="h-2 w-16 rounded bg-white/75" />
            </div>
            <div className="rounded-lg border border-white/10 bg-white/5 p-1.5">
              <div className="h-2 w-20 rounded bg-white/30" />
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-sky-300/20 bg-[#0b1326] p-3">
          <div className="mb-2 flex items-center gap-1 text-[10px] text-sky-200">
            <Calendar className="h-3 w-3" /> 2. Time Grid
          </div>
          <div className="grid grid-cols-3 gap-1">
            {[1, 0, 1, 1, 0, 1].map((open, i) => (
              <div
                key={i}
                className={`h-5 rounded ${
                  i === 0
                    ? 'bg-sky-300'
                    : open
                    ? 'bg-emerald-400/25'
                    : 'bg-white/10 opacity-40'
                }`}
              />
            ))}
          </div>
        </div>
        <div className="rounded-xl border border-emerald-300/25 bg-[#0b1326] p-3">
          <div className="mb-2 text-[10px] text-emerald-300">3. Confirmed</div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-300" />
            <div className="space-y-1 flex-1">
              <div className="h-2 w-full rounded bg-white/30" />
              <div className="h-1.5 w-2/3 rounded bg-white/15" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <div className="rounded-xl border border-rose-300/20 bg-[#0b1326] p-3">
        <div className="mb-2 flex justify-between text-[10px] text-rose-200">
          <span>Track Progress</span>
          <span>65%</span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
          <div className="h-full w-2/3 rounded-full bg-gradient-to-r from-rose-300 to-amber-200" />
        </div>
        <div className="mt-3 rounded-lg bg-amber-200/20 px-2 py-1 text-[9px] text-amber-100">
          Next: Module 02
        </div>
      </div>
      <div className="rounded-xl border border-rose-300/20 bg-[#0b1326] p-3">
        <div className="mb-2 text-[10px] text-rose-200">Lesson Card</div>
        <div className="space-y-1.5">
          <div className="h-2 w-4/5 rounded bg-white/40" />
          <div className="h-1.5 w-full rounded bg-white/15" />
          <div className="h-1.5 w-3/4 rounded bg-white/15" />
        </div>
      </div>
      <div className="rounded-xl border border-emerald-300/25 bg-[#0b1326] p-3">
        <div className="mb-2 text-[10px] text-emerald-300">Checkpoint Feedback</div>
        <div className="space-y-1">
          <div className="rounded bg-white/5 px-2 py-1 text-[8px] text-white/40">Option A</div>
          <div className="rounded border border-emerald-300/50 bg-emerald-400/20 px-2 py-1 text-[8px] text-emerald-100">
            Option B ✓
          </div>
        </div>
      </div>
    </div>
  );
}

export function CaseStudyDrawer() {
  const caseStudyProject = usePortfolioStore((s) => s.caseStudyProject);
  const openCaseStudy = usePortfolioStore((s) => s.openCaseStudy);

  if (!caseStudyProject) return null;

  const project = PROJECTS[caseStudyProject];

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-sm"
      onClick={() => openCaseStudy(null)}
    >
      <aside
        className="glass-panel-warm custom-scroll flex h-full w-full max-w-2xl flex-col overflow-y-auto border-l border-amber-200/20 p-6 sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <button
              type="button"
              onClick={() => openCaseStudy(null)}
              className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-amber-200 hover:text-amber-100"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back</span>
            </button>
            <div className="flex items-center gap-2 text-[11px] text-amber-50/70">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: project.accentColor }}
              />
              <span>Case Study {project.number} · {project.zoneName}</span>
            </div>
            <h2 className="mt-1 font-display text-2xl font-bold text-amber-50">
              {project.title}
            </h2>
            <p className="text-xs text-amber-100/75">{project.productName}</p>
          </div>

          <button
            type="button"
            onClick={() => openCaseStudy(null)}
            className="rounded-full p-1.5 text-amber-50/70 hover:bg-white/10 hover:text-amber-50"
            aria-label="Close case study drawer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-6 space-y-6 text-sm leading-relaxed text-amber-50/85">
          {/* Core quote */}
          <div className="rounded-2xl border border-amber-200/20 bg-amber-300/[0.06] p-4">
            <div className="text-[11px] font-medium uppercase tracking-wider text-amber-200">
              Core Design Belief
            </div>
            <p className="mt-1 font-display text-lg font-bold text-amber-50">
              “{project.insightQuote}”
            </p>
          </div>

          {/* Context */}
          <section>
            <h3 className="flex items-center gap-2 font-display text-base font-semibold text-amber-50">
              <Target className="h-4 w-4 text-amber-200" />
              <span>Context & Problem</span>
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-amber-50/80">{project.context}</p>
          </section>

          {/* Users & Role */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <h4 className="flex items-center gap-1.5 text-xs font-semibold text-amber-100">
                <Users className="h-3.5 w-3.5 text-amber-200" />
                Target Users
              </h4>
              <p className="mt-2 text-xs leading-relaxed text-amber-50/75">{project.targetUsers}</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <h4 className="flex items-center gap-1.5 text-xs font-semibold text-amber-100">
                <Layers className="h-3.5 w-3.5 text-amber-200" />
                Role & Scope
              </h4>
              <p className="mt-2 text-xs leading-relaxed text-amber-50/75">{project.roleAndScope}</p>
            </div>
          </div>

          {/* Key Flows */}
          <section>
            <h3 className="font-display text-base font-semibold text-amber-50">Key Flows</h3>
            <ul className="mt-2.5 space-y-2">
              {project.keyFlows.map((flow, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-xs text-amber-50/80">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-300" />
                  <span>{flow}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* Design Decisions */}
          <section>
            <h3 className="font-display text-base font-semibold text-amber-50">
              Information Hierarchy & UX Decisions
            </h3>
            <div className="mt-2.5 space-y-2.5">
              {project.decisions.map((d, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-white/10 bg-white/[0.04] p-3.5"
                >
                  <div className="text-xs font-semibold text-amber-100">{d.title}</div>
                  <p className="mt-1 text-xs text-amber-50/75">{d.rationale}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Visual UI Preview / Optional Real Screenshots */}
          <section>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-base font-semibold text-amber-50">
                Preview Highlights
              </h3>
              <span className="rounded-full border border-white/15 bg-white/[0.04] px-2.5 py-0.5 text-[10px] text-amber-100/70">
                {project.screenshotUrls && project.screenshotUrls.length > 0
                  ? 'Project Screens'
                  : 'Schematic UX Wireframe · Ready for Real Screens'}
              </span>
            </div>

            {project.screenshotUrls && project.screenshotUrls.length > 0 ? (
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {project.screenshotUrls.map((shot, idx) => (
                  <figure
                    key={idx}
                    className="overflow-hidden rounded-2xl border border-white/10 bg-[#0d1224]/80"
                  >
                    <img
                      src={shot.src}
                      alt={shot.caption}
                      className="h-44 w-full object-cover"
                    />
                    <figcaption className="px-3 py-2 text-[11px] text-amber-50/75">
                      {shot.caption}
                    </figcaption>
                  </figure>
                ))}
              </div>
            ) : (
              <div className="mt-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3">
                <SchematicPreview projectId={project.id} />
              </div>
            )}

            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {project.previewHighlights.map((item, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-white/10 bg-[#0d1224]/70 p-3.5"
                >
                  <div
                    className="mb-2 h-1.5 w-10 rounded-full"
                    style={{ backgroundColor: project.accentColor }}
                  />
                  <div className="text-xs font-semibold text-amber-50">{item.label}</div>
                  <p className="mt-1 text-[11px] leading-relaxed text-amber-50/70">
                    {item.detail}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Honest learnings */}
          <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold text-amber-100">
              <Lightbulb className="h-3.5 w-3.5 text-amber-200" />
              Honest Learnings & Notes
            </h3>
            <ul className="mt-2 space-y-1.5 text-xs text-amber-50/75">
              {project.learnings.map((l, idx) => (
                <li key={idx}>• {l}</li>
              ))}
            </ul>
          </section>
        </div>
      </aside>
    </div>
  );
}
