import { useState } from 'react';
import { ArrowRight, ChevronDown, ChevronUp, Compass, Navigation } from 'lucide-react';
import { ZONE_BY_ID, type ProjectId } from '../../data/portfolioData';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import { playSoftClick } from '../../utils/sound';

const HUB_TEASERS: { id: ProjectId; title: string; teaser: string; color: string }[] = [
  {
    id: 'trading',
    title: 'Orbi Trade',
    teaser: 'When everything moves fast, how do you make the right information easier to find?',
    color: '#38e8ff',
  },
  {
    id: 'booking',
    title: 'Booka',
    teaser: "What if making a reservation didn't feel like a task?",
    color: '#7dd3fc',
  },
  {
    id: 'pilot',
    title: '14daypilot',
    teaser: 'Every pilot starts somewhere. How do you make the next step clear?',
    color: '#f87171',
  },
];

export function ZonePromptBar() {
  const mode = usePortfolioStore((s) => s.mode);
  const hasStarted = usePortfolioStore((s) => s.hasStarted);
  const activeZone = usePortfolioStore((s) => s.activeZone);
  const hoveredZone = usePortfolioStore((s) => s.hoveredZone);
  const openOverlay = usePortfolioStore((s) => s.openOverlay);
  const journalOpen = usePortfolioStore((s) => s.journalOpen);
  const targetZone = usePortfolioStore((s) => s.targetZone);
  const exploredProjects = usePortfolioStore((s) => s.exploredProjects);
  const openZoneOverlay = usePortfolioStore((s) => s.openZoneOverlay);
  const navigateToZone = usePortfolioStore((s) => s.navigateToZone);
  const audioMuted = usePortfolioStore((s) => s.audioMuted);
  const [mobileHubCollapsed, setMobileHubCollapsed] = useState(false);

  if (mode !== '3d' || !hasStarted || openOverlay !== 'none' || journalOpen) return null;

  const displayZoneId = hoveredZone || activeZone;
  const zone = ZONE_BY_ID[displayZoneId];
  const isAtHub = activeZone === 'hub' && !hoveredZone && !targetZone;

  return (
    <div className="pointer-events-none fixed bottom-[7.5rem] left-0 right-0 z-20 flex flex-col items-center gap-2.5 px-4 md:bottom-4 md:pl-64 md:pr-44">
      {isAtHub ? (
        <>
          {/* Desktop: spacious 3-column Compass Plaza card */}
          <div className="pointer-events-auto glass-panel hidden w-full max-w-2xl rounded-2xl p-4 lg:block">
            <div className="mb-2.5 flex items-center justify-between gap-2 px-1">
              <div className="flex items-center gap-2 text-xs font-medium text-amber-100">
                <Compass className="h-3.5 w-3.5 text-amber-200" />
                <span>Compass Plaza · Choose a glowing trail</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  playSoftClick(audioMuted);
                  navigateToZone('observatory', true);
                }}
                className="text-[11px] font-medium text-amber-200/85 hover:text-amber-100"
              >
                Or visit Observatory →
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {HUB_TEASERS.map((item) => {
                const explored = exploredProjects.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      playSoftClick(audioMuted);
                      navigateToZone(item.id, true);
                    }}
                    className="group rounded-xl border border-white/10 bg-white/[0.04] p-3 text-left transition-all hover:border-amber-200/40 hover:bg-white/[0.09]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-xs font-semibold text-amber-50">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: item.color, boxShadow: `0 0 8px ${item.color}` }}
                        />
                        {item.title}
                      </span>
                      {explored && (
                        <span className="rounded-full bg-emerald-400/15 px-1.5 py-0.5 text-[9px] font-semibold text-emerald-300">
                          Explored
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-amber-50/70">
                      “{item.teaser}”
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Mobile: ultra-compact collapsible 1-row quick-jump bar so rover stays clear */}
          <div className="pointer-events-auto glass-panel w-full max-w-md rounded-2xl p-2.5 lg:hidden">
            <div className="flex items-center justify-between gap-2 px-0.5">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-amber-100">
                <Compass className="h-3.5 w-3.5 text-amber-200" />
                <span>Choose a trail</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    playSoftClick(audioMuted);
                    navigateToZone('observatory', true);
                  }}
                  className="text-[10px] font-medium text-amber-200/90 hover:text-amber-100"
                >
                  Observatory →
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playSoftClick(audioMuted);
                    setMobileHubCollapsed((v) => !v);
                  }}
                  aria-label={mobileHubCollapsed ? 'Expand trails bar' : 'Collapse trails bar'}
                  className="rounded-full border border-white/10 bg-white/[0.06] p-1 text-amber-100/80"
                >
                  {mobileHubCollapsed ? (
                    <ChevronUp className="h-3 w-3" />
                  ) : (
                    <ChevronDown className="h-3 w-3" />
                  )}
                </button>
              </div>
            </div>

            {!mobileHubCollapsed && (
              <div className="mt-2 grid grid-cols-3 gap-1.5">
                {HUB_TEASERS.map((item) => {
                  const explored = exploredProjects.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        playSoftClick(audioMuted);
                        navigateToZone(item.id, true);
                      }}
                      className="flex items-center justify-center gap-1 rounded-xl border border-white/12 bg-white/[0.05] px-2 py-2 text-[11px] font-semibold text-amber-50 transition-all active:scale-[0.97]"
                    >
                      <span
                        className="h-1.5 w-1.5 shrink-0 rounded-full"
                        style={{ backgroundColor: item.color, boxShadow: `0 0 6px ${item.color}` }}
                      />
                      <span className="truncate">{item.title}</span>
                      {explored && (
                        <span className="text-[9px] font-bold text-emerald-300">✓</span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="pointer-events-auto glass-panel flex w-full max-w-xl items-center justify-between gap-4 rounded-2xl px-4 py-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{
                  backgroundColor: zone.accentColor,
                  boxShadow: `0 0 10px ${zone.accentColor}`,
                }}
              />
              <span className="truncate font-display text-sm font-semibold text-amber-50">
                {zone.name}
              </span>
              {targetZone && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-300/15 px-2 py-0.5 text-[10px] text-amber-100">
                  <Navigation className="h-2.5 w-2.5" />
                  Cruising…
                </span>
              )}
            </div>
            <p className="mt-0.5 truncate text-xs text-amber-50/70">{zone.teaser}</p>
          </div>

          {zone.interactiveOverlay !== 'none' && (
            <button
              type="button"
              onClick={() => {
                playSoftClick(audioMuted);
                openZoneOverlay(zone.interactiveOverlay);
              }}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-amber-200 px-3.5 py-1.5 text-xs font-semibold text-[#171628] transition-transform hover:scale-[1.03]"
            >
              <span>Enter</span>
              <kbd className="hidden rounded bg-[#171628]/20 px-1.5 py-0.5 font-mono text-[10px] font-bold sm:inline">
                E
              </kbd>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
