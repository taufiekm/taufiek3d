import { useState } from 'react';
import { Compass, Download, Info, Mail, MapPin, Sparkles, Wrench, X } from 'lucide-react';
import { DESIGNER_PROFILE } from '../../data/portfolioData';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import { playSoftClick } from '../../utils/sound';

export function DesignerStudioOverlay() {
  const openOverlay = usePortfolioStore((s) => s.openOverlay);
  const closeOverlays = usePortfolioStore((s) => s.closeOverlays);
  const exploreAgain = usePortfolioStore((s) => s.exploreAgain);
  const audioMuted = usePortfolioStore((s) => s.audioMuted);
  const [contactNoteOpen, setContactNoteOpen] = useState(false);

  if (openOverlay !== 'studio') return null;

  const { contact } = DESIGNER_PROFILE;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#070a18]/55 p-3 pt-16 backdrop-blur-sm sm:p-6 sm:pt-20"
      onClick={closeOverlays}
    >
      <div
        className="glass-panel-warm custom-scroll max-h-[86vh] w-full max-w-3xl overflow-y-auto rounded-3xl p-6 sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/30 bg-amber-300/10 px-3 py-1 text-[11px] font-medium text-amber-100">
              <Sparkles className="h-3.5 w-3.5 text-amber-200" />
              <span>Scene 07 · Designer Studio Basecamp</span>
            </div>
            <h2 className="mt-2 font-display text-2xl font-bold text-amber-50 sm:text-3xl">
              {DESIGNER_PROFILE.heading}
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
              <span className="font-medium text-amber-200">{DESIGNER_PROFILE.role}</span>
              <span className="inline-flex items-center gap-1 text-amber-50/65">
                <MapPin className="h-3 w-3 text-amber-200/80" />
                {DESIGNER_PROFILE.location}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={closeOverlays}
            className="rounded-full p-1.5 text-amber-50/70 hover:bg-white/10 hover:text-amber-50"
            aria-label="Close studio overlay"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-amber-50/85">
          {DESIGNER_PROFILE.intro}
        </p>

        {/* Core strengths */}
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {DESIGNER_PROFILE.coreStrengths.map((item, idx) => (
            <div key={idx} className="rounded-2xl border border-white/10 bg-white/[0.04] p-3.5">
              <div className="text-xs font-semibold text-amber-50">{item.title}</div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-amber-50/70">{item.detail}</p>
            </div>
          ))}
        </div>

        {/* Tools */}
        <div className="mt-5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-100">
            <Wrench className="h-3.5 w-3.5 text-amber-200" />
            <span>Tools & Stack</span>
          </div>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {DESIGNER_PROFILE.tools.map((tool) => (
              <span
                key={tool}
                className="rounded-full border border-amber-200/20 bg-white/[0.05] px-3 py-1 text-xs font-medium text-amber-50/90"
              >
                {tool}
              </span>
            ))}
          </div>
        </div>

        {/* Experience focus timeline hooks */}
        <div className="mt-5 space-y-2.5">
          <div className="text-xs font-semibold text-amber-100">Focus Areas</div>
          {DESIGNER_PROFILE.timelineHooks.map((exp, idx) => (
            <div
              key={idx}
              className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-amber-50">{exp.role}</span>
                <span className="text-[11px] text-amber-200/85">{exp.focus}</span>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-amber-50/70">
                {exp.description}
              </p>
            </div>
          ))}
        </div>

        {/* Clickable direct email */}
        {contact.email && (
          <div className="mt-5 flex flex-wrap items-center gap-2 text-xs text-amber-50/80">
            <Mail className="h-3.5 w-3.5 text-amber-200" />
            <a
              href={`mailto:${contact.email}`}
              className="font-medium text-amber-100 underline decoration-amber-200/40 underline-offset-4 transition-colors hover:text-amber-50 hover:decoration-amber-200"
            >
              {contact.email}
            </a>
          </div>
        )}

        {/* CTAs */}
        <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-white/10 pt-5">
          {contact.email ? (
            <a
              href={`mailto:${contact.email}`}
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-amber-200 to-amber-300 px-5 py-2.5 text-xs font-semibold text-[#171628] shadow-glow"
            >
              <Mail className="h-3.5 w-3.5" />
              <span>Let's Work Together</span>
            </a>
          ) : (
            <button
              type="button"
              onClick={() => {
                playSoftClick(audioMuted);
                setContactNoteOpen((v) => !v);
              }}
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-amber-200 to-amber-300 px-5 py-2.5 text-xs font-semibold text-[#171628] shadow-glow"
            >
              <Mail className="h-3.5 w-3.5" />
              <span>Let's Work Together</span>
            </button>
          )}

          {contact.cvUrl ? (
            <a
              href={contact.cvUrl}
              download
              className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-4 py-2.5 text-xs font-medium text-amber-50 hover:bg-white/10"
            >
              <Download className="h-3.5 w-3.5 text-amber-200" />
              <span>Download CV</span>
            </a>
          ) : (
            <button
              type="button"
              onClick={() => {
                playSoftClick(audioMuted);
                setContactNoteOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-4 py-2.5 text-xs font-medium text-amber-50/80 hover:bg-white/10"
            >
              <Download className="h-3.5 w-3.5 text-amber-200/80" />
              <span>Download CV</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              playSoftClick(audioMuted);
              exploreAgain();
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.03] px-4 py-2.5 text-xs font-medium text-amber-100 hover:bg-white/10"
          >
            <Compass className="h-3.5 w-3.5" />
            <span>Explore Again</span>
          </button>
        </div>

        {/* Honest placeholder notice until real contact/CV URLs are configured */}
        {contactNoteOpen && (
          <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-amber-200/25 bg-amber-300/[0.08] p-3.5 text-xs text-amber-50/85">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-200" />
            <div>
              <div className="font-semibold text-amber-100">
                {contact.email ? 'CV PDF not attached yet' : 'Ready for your real contact details'}
              </div>
              <p className="mt-0.5 leading-relaxed text-amber-50/75">
                {contact.email ? (
                  <>
                    Reach out directly at{' '}
                    <a
                      href={`mailto:${contact.email}`}
                      className="font-medium text-amber-100 underline decoration-amber-200/40 underline-offset-2"
                    >
                      {contact.email}
                    </a>{' '}
                    to request the latest CV, or set <code>cvUrl</code> in{' '}
                    <code>src/data/portfolioData.ts</code> to enable one-click downloads.
                  </>
                ) : (
                  <>
                    {contact.availabilityNote} Add your real <code>email</code>, <code>cvUrl</code>,
                    and <code>links</code> inside <code>src/data/portfolioData.ts</code> to activate
                    direct contact and CV downloads.
                  </>
                )}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
