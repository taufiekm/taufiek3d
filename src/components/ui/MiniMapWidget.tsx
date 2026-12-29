import { X } from 'lucide-react';
import { ZONES } from '../../data/portfolioData';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import { playSoftClick } from '../../utils/sound';
import { ISLAND_SCALE } from '../../utils/terrain';

export function MiniMapWidget() {
  const mode = usePortfolioStore((s) => s.mode);
  const miniMapOpen = usePortfolioStore((s) => s.miniMapOpen);
  const toggleMiniMap = usePortfolioStore((s) => s.toggleMiniMap);
  const activeZone = usePortfolioStore((s) => s.activeZone);
  const exploredProjects = usePortfolioStore((s) => s.exploredProjects);
  const navigateToZone = usePortfolioStore((s) => s.navigateToZone);
  const roverPos = usePortfolioStore((s) => s.roverPos);
  const audioMuted = usePortfolioStore((s) => s.audioMuted);

  if (mode !== '3d' || !miniMapOpen) return null;

  // Map scaled world coordinates to SVG percentages [10..90]
  const roverX = Math.max(10, Math.min(90, 50 + (roverPos[0] / (26 * ISLAND_SCALE)) * 38));
  const roverY = Math.max(10, Math.min(90, 52 + (roverPos[2] / (24 * ISLAND_SCALE)) * 38));

  return (
    <aside className="fixed right-4 top-16 z-40 w-72 sm:right-6">
      <div className="glass-panel-warm rounded-2xl p-3.5">
        <div className="mb-2 flex items-center justify-between">
          <div>
            <h2 className="font-display text-xs font-semibold tracking-wide text-amber-50">
              Island Mini-Map
            </h2>
            <p className="text-[10px] text-amber-50/60">Click any zone to autopilot there</p>
          </div>
          <button
            type="button"
            onClick={() => toggleMiniMap(false)}
            className="rounded-full p-1 text-amber-50/60 hover:bg-white/10 hover:text-amber-50"
            aria-label="Close mini-map"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="relative h-56 w-full overflow-hidden rounded-xl border border-amber-200/15 bg-[#0e1326]/90">
          {/* Stylized island silhouette & golden paths */}
          <svg viewBox="0 0 100 100" className="h-full w-full">
            <path
              d="M50 8 C66 8 76 18 82 32 C90 42 93 56 86 68 C80 80 68 86 58 91 C50 95 42 91 34 86 C20 82 10 70 12 56 C10 42 18 28 28 20 C36 12 42 8 50 8 Z"
              fill="#d98d72"
              fillOpacity="0.28"
              stroke="#ffd685"
              strokeOpacity="0.28"
              strokeWidth="0.9"
            />
            <path
              d="M50 84 L50 63 L22 62 M50 63 L27 31 M50 63 L51 37 L58 16"
              fill="none"
              stroke="#ffd97d"
              strokeOpacity="0.55"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
            <path
              d="M50 63 L78 58"
              fill="none"
              stroke="#e5dfd5"
              strokeOpacity="0.45"
              strokeWidth="1.2"
              strokeDasharray="2 2"
            />
          </svg>

          {/* 7 Clickable zone nodes */}
          {ZONES.map((z) => {
            const isCurrent = activeZone === z.id;
            const isExplored =
              (z.id === 'trading' || z.id === 'booking' || z.id === 'pilot') &&
              exploredProjects.includes(z.id);
            return (
              <button
                key={z.id}
                type="button"
                onClick={() => {
                  playSoftClick(audioMuted);
                  navigateToZone(z.id, false);
                }}
                style={{ left: `${z.mapCoords.x}%`, top: `${z.mapCoords.y}%` }}
                className="group absolute -translate-x-1/2 -translate-y-1/2"
                title={z.name}
              >
                <span
                  className={`flex h-5 w-5 items-center justify-center rounded-full border text-[9px] font-bold transition-transform group-hover:scale-125 ${
                    isCurrent
                      ? 'scale-110 border-white bg-amber-200 text-[#151526] shadow-glow'
                      : 'border-white/50 bg-[#14172b]/90 text-amber-50'
                  }`}
                >
                  {isExplored ? '✓' : z.order}
                </span>
                <span className="pointer-events-none absolute left-1/2 top-5 -translate-x-1/2 whitespace-nowrap rounded bg-[#0c0f20]/90 px-1.5 py-0.5 text-[9px] font-medium text-amber-50/90 opacity-0 transition-opacity group-hover:opacity-100">
                  {z.shortLabel}
                </span>
              </button>
            );
          })}

          {/* Live UFO Rover position indicator */}
          <div
            style={{ left: `${roverX}%`, top: `${roverY}%` }}
            className="pointer-events-none absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_0_10px_#ffd166]"
          />
        </div>

        {/* Quick list */}
        <div className="mt-2.5 grid grid-cols-2 gap-1.5">
          {ZONES.filter((z) => z.id !== 'arrival').map((z) => (
            <button
              key={z.id}
              type="button"
              onClick={() => {
                playSoftClick(audioMuted);
                navigateToZone(z.id, z.interactiveOverlay !== 'none');
              }}
              className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2 py-1 text-[10px] font-medium text-amber-50/85 hover:border-amber-200/40 hover:bg-white/[0.09]"
            >
              <span
                className="h-1.5 w-1.5 shrink-0 rounded-full"
                style={{ backgroundColor: z.accentColor }}
              />
              <span className="truncate">{z.shortLabel}</span>
            </button>
          ))}
        </div>
      </div>
    </aside>
  );
}
