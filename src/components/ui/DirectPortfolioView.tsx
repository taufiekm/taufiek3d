import { ArrowRight, CheckCircle2, Compass, FileText, Mail, MapPin, Play, Sparkles, Wrench } from 'lucide-react';
import {
  CONNECTING_DOTS,
  DESIGNER_PROFILE,
  PROJECTS,
  SITE_META,
  type ProjectId,
} from '../../data/portfolioData';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import { playSoftClick } from '../../utils/sound';

const ORDER: ProjectId[] = ['trading', 'booking', 'pilot'];

export function DirectPortfolioView() {
  const mode = usePortfolioStore((s) => s.mode);
  const setMode = usePortfolioStore((s) => s.setMode);
  const exploredProjects = usePortfolioStore((s) => s.exploredProjects);
  const openZoneOverlay = usePortfolioStore((s) => s.openZoneOverlay);
  const openCaseStudy = usePortfolioStore((s) => s.openCaseStudy);
  const webglFailed = usePortfolioStore((s) => s.webglFailed);
  const audioMuted = usePortfolioStore((s) => s.audioMuted);

  if (mode !== 'direct') return null;

  return (
    <main className="custom-scroll fixed inset-0 z-20 overflow-y-auto bg-[radial-gradient(circle_at_20%_10%,rgba(45,212,191,0.14),transparent_38%),radial-gradient(circle_at_85%_18%,rgba(167,139,250,0.16),transparent_40%),radial-gradient(circle_at_50%_95%,rgba(235,169,141,0.14),transparent_42%),#0b0e1e] pt-20">
      <div className="mx-auto max-w-5xl px-5 pb-20 sm:px-8">
        {webglFailed && (
          <div className="mb-6 rounded-2xl border border-amber-200/30 bg-amber-300/10 px-4 py-3 text-xs text-amber-100">
            WebGL isn't available in this browser context right now, so you're viewing the full Direct Portfolio mode with all interactive demos and case studies intact.
          </div>
        )}

        {/* Hero */}
        <section className="glass-panel-warm rounded-3xl p-7 sm:p-10">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/25 bg-amber-300/10 px-3 py-1 text-[11px] font-medium text-amber-100">
            <Sparkles className="h-3.5 w-3.5 text-amber-200" />
            <span>{DESIGNER_PROFILE.name} · {DESIGNER_PROFILE.role}</span>
          </div>
          <h1 className="mt-3 font-display text-3xl font-bold leading-tight text-amber-50 sm:text-4xl">
            {SITE_META.title}
          </h1>
          <p className="mt-2 text-base font-medium text-amber-200/90">{SITE_META.tagline}</p>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-amber-50/80">
            {SITE_META.greeting}
          </p>
          <div className="mt-3 inline-flex items-center gap-1.5 text-xs text-amber-50/65">
            <MapPin className="h-3.5 w-3.5 text-amber-200/80" />
            <span>{DESIGNER_PROFILE.location}</span>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            {!webglFailed && (
              <button
                type="button"
                onClick={() => {
                  playSoftClick(audioMuted);
                  setMode('3d');
                }}
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-amber-200 to-amber-300 px-5 py-2.5 text-xs font-semibold text-[#171628] shadow-glow"
              >
                <Compass className="h-4 w-4" />
                <span>Switch to Interactive 3D Island</span>
              </button>
            )}
            <a
              href="#projects"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-4 py-2.5 text-xs font-medium text-amber-50 hover:bg-white/10"
            >
              <span>Browse Case Studies</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </section>

        {/* Three Projects */}
        <section id="projects" className="mt-10">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="font-display text-2xl font-bold text-amber-50">Selected Projects</h2>
              <p className="text-xs text-amber-50/65">
                Each project includes a quick simulated UX demo and an honest full case study drawer.
              </p>
            </div>
            <span className="text-xs text-amber-200">{exploredProjects.length}/3 explored</span>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {ORDER.map((id) => {
              const p = PROJECTS[id];
              const explored = exploredProjects.includes(id);
              return (
                <article
                  key={id}
                  className="glass-panel flex flex-col justify-between rounded-3xl p-5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="rounded-full px-2.5 py-0.5 text-[10px] font-bold text-[#121626]"
                        style={{ backgroundColor: p.accentColor }}
                      >
                        {p.number} · {p.zoneName}
                      </span>
                      {explored && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-300">
                          <CheckCircle2 className="h-3 w-3" /> Explored
                        </span>
                      )}
                    </div>
                    <h3 className="mt-3 font-display text-xl font-bold text-amber-50">{p.title}</h3>
                    <p className="text-[11px] font-medium text-amber-100/75">{p.productName}</p>
                    <p className="mt-3 text-xs leading-relaxed text-amber-50/75">{p.teaser}</p>
                    <p className="mt-3 border-l-2 border-amber-200/35 pl-2.5 text-[11px] italic text-amber-100/85">
                      “{p.insightQuote}”
                    </p>
                  </div>

                  <div className="mt-5 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        playSoftClick(audioMuted);
                        openZoneOverlay(id);
                      }}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-amber-200 px-3.5 py-2 text-xs font-semibold text-[#171628]"
                    >
                      <Play className="h-3 w-3" />
                      <span>Try Demo</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playSoftClick(audioMuted);
                        openCaseStudy(id);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-3.5 py-2 text-xs font-medium text-amber-50 hover:bg-white/10"
                    >
                      <FileText className="h-3 w-3 text-amber-200" />
                      <span>Case Study</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Connecting the Dots */}
        <section className="glass-panel mt-10 rounded-3xl p-6 sm:p-8">
          <div className="flex items-center gap-2 text-xs font-medium text-amber-200">
            <Compass className="h-3.5 w-3.5" />
            <span>Connecting the Dots</span>
          </div>
          <h2 className="mt-1 font-display text-2xl font-bold text-amber-50">
            One Design Philosophy Across Industries
          </h2>
          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
            {CONNECTING_DOTS.map((item) => (
              <div key={item.projectId} className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                <div className="text-xs font-semibold text-amber-50">{item.label}</div>
                <div className="mt-1 text-[11px] text-amber-50/60">{item.challenge}</div>
                <div
                  className="mt-2 font-display text-2xl font-bold"
                  style={{ color: item.accentColor }}
                >
                  {item.principle}
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-amber-50/75">{item.summary}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Meet the Designer */}
        <section className="glass-panel mt-10 rounded-3xl p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-2xl">
              <h2 className="font-display text-2xl font-bold text-amber-50">
                {DESIGNER_PROFILE.heading}
              </h2>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                <span className="font-medium text-amber-200">{DESIGNER_PROFILE.role}</span>
                <span className="inline-flex items-center gap-1 text-amber-50/65">
                  <MapPin className="h-3 w-3 text-amber-200/80" />
                  {DESIGNER_PROFILE.location}
                </span>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-amber-50/80">
                {DESIGNER_PROFILE.intro}
              </p>
            </div>
            <div className="flex flex-col items-start gap-2 sm:items-end">
              <button
                type="button"
                onClick={() => openZoneOverlay('studio')}
                className="inline-flex items-center gap-2 rounded-full bg-amber-200 px-5 py-2.5 text-xs font-semibold text-[#171628]"
              >
                <Mail className="h-3.5 w-3.5" />
                <span>Contact & Profile Details</span>
              </button>
              {DESIGNER_PROFILE.contact.email && (
                <a
                  href={`mailto:${DESIGNER_PROFILE.contact.email}`}
                  className="text-xs font-medium text-amber-100/90 underline decoration-amber-200/40 underline-offset-4 transition-colors hover:text-amber-50"
                >
                  {DESIGNER_PROFILE.contact.email}
                </a>
              )}
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <Wrench className="mr-1 h-3.5 w-3.5 text-amber-200" />
            {DESIGNER_PROFILE.tools.map((tool) => (
              <span
                key={tool}
                className="rounded-full border border-white/15 bg-white/[0.04] px-3 py-1 text-xs text-amber-50/90"
              >
                {tool}
              </span>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
