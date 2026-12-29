import { Maximize2, X } from 'lucide-react';
import { ZONE_BY_ID, ZONES } from '../../data/portfolioData';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import { playSoftClick } from '../../utils/sound';
import { ISLAND_SCALE } from '../../utils/terrain';

function IslandRadarSvg({
  roverX,
  roverY,
  headingDeg,
  targetX,
  targetY,
  compact,
  activeZone,
  targetZone,
  exploredProjects,
}: {
  roverX: number;
  roverY: number;
  headingDeg: number;
  targetX: number | null;
  targetY: number | null;
  compact: boolean;
  activeZone: string;
  targetZone: string | null;
  exploredProjects: string[];
}) {
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full">
      {/* Island silhouette */}
      <path
        d="M50 8 C66 8 76 18 82 32 C90 42 93 56 86 68 C80 80 68 86 58 91 C50 95 42 91 34 86 C20 82 10 70 12 56 C10 42 18 28 28 20 C36 12 42 8 50 8 Z"
        fill="#d98d72"
        fillOpacity="0.28"
        stroke="#ffd685"
        strokeOpacity="0.32"
        strokeWidth={compact ? 1.4 : 0.9}
      />
      {/* Golden trails */}
      <path
        d="M50 84 L50 63 L22 62 M50 63 L27 31 M50 63 L51 37 L58 16"
        fill="none"
        stroke="#ffd97d"
        strokeOpacity="0.58"
        strokeWidth={compact ? 1.9 : 1.2}
        strokeLinecap="round"
      />
      <path
        d="M50 63 L78 58"
        fill="none"
        stroke="#e5dfd5"
        strokeOpacity="0.48"
        strokeWidth={compact ? 1.8 : 1.2}
        strokeDasharray="2.5 2.5"
      />

      {/* Dashed autopilot target route line */}
      {targetX !== null && targetY !== null && (
        <line
          x1={roverX}
          y1={roverY}
          x2={targetX}
          y2={targetY}
          stroke="#38e8ff"
          strokeWidth={compact ? 2.2 : 1.5}
          strokeDasharray="3.2 2.4"
          strokeLinecap="round"
          opacity="0.92"
        />
      )}

      {/* Compact zone beacons (expanded mode renders clickable HTML pins on top) */}
      {compact &&
        ZONES.filter((z) => z.id !== 'arrival').map((z) => {
          const isCurrent = activeZone === z.id;
          const isTarget = targetZone === z.id;
          const isExplored =
            (z.id === 'trading' || z.id === 'booking' || z.id === 'pilot') &&
            exploredProjects.includes(z.id);
          return (
            <g key={z.id}>
              {(isCurrent || isTarget) && (
                <circle
                  cx={z.mapCoords.x}
                  cy={z.mapCoords.y}
                  r="6.2"
                  fill="none"
                  stroke={isTarget ? '#38e8ff' : z.accentColor}
                  strokeWidth="1.2"
                  opacity="0.7"
                />
              )}
              <circle
                cx={z.mapCoords.x}
                cy={z.mapCoords.y}
                r={isCurrent ? 3.8 : 3.0}
                fill={isExplored ? '#34d399' : z.accentColor}
                stroke={isCurrent ? '#ffffff' : 'rgba(15,20,38,0.85)'}
                strokeWidth={isCurrent ? 1.2 : 0.8}
              />
            </g>
          );
        })}

      {/* Live rotating UFO rover vision cone & directional arrow */}
      <g transform={`translate(${roverX}, ${roverY}) rotate(${headingDeg})`}>
        {/* Soft forward vision cone */}
        <path
          d="M0 0 L-10 -18 A20 20 0 0 1 10 -18 Z"
          fill="rgba(255, 224, 130, 0.24)"
        />
        {/* Crisp directional arrow pointing along rover heading */}
        <polygon
          points="0,-7.5 4.8,5.2 0,2.4 -4.8,5.2"
          fill="#ffffff"
          stroke="#11162c"
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}

export function MiniMapWidget() {
  const mode = usePortfolioStore((s) => s.mode);
  const hasStarted = usePortfolioStore((s) => s.hasStarted);
  const openOverlay = usePortfolioStore((s) => s.openOverlay);
  const journalOpen = usePortfolioStore((s) => s.journalOpen);
  const miniMapOpen = usePortfolioStore((s) => s.miniMapOpen);
  const toggleMiniMap = usePortfolioStore((s) => s.toggleMiniMap);
  const activeZone = usePortfolioStore((s) => s.activeZone);
  const targetZone = usePortfolioStore((s) => s.targetZone);
  const exploredProjects = usePortfolioStore((s) => s.exploredProjects);
  const navigateToZone = usePortfolioStore((s) => s.navigateToZone);
  const roverPos = usePortfolioStore((s) => s.roverPos);
  const roverHeading = usePortfolioStore((s) => s.roverHeading);
  const audioMuted = usePortfolioStore((s) => s.audioMuted);

  if (mode !== '3d' || !hasStarted || openOverlay !== 'none' || journalOpen) return null;

  // Map scaled world coordinates to SVG percentages [10..90]
  const roverX = Math.max(10, Math.min(90, 50 + (roverPos[0] / (26 * ISLAND_SCALE)) * 38));
  const roverY = Math.max(10, Math.min(90, 52 + (roverPos[2] / (24 * ISLAND_SCALE)) * 38));
  // Heading: 0 (+Z south) -> 180°, Math.PI (-Z north) -> 0°, +PI/2 (+X east) -> 90°
  const headingDeg = 180 - (roverHeading * 180) / Math.PI;
  const targetCoords = targetZone ? ZONE_BY_ID[targetZone].mapCoords : null;
  const currentLabel = ZONE_BY_ID[activeZone].shortLabel;

  // Always-On Compact Live Radar (top-right corner)
  if (!miniMapOpen) {
    return (
      <button
        type="button"
        onClick={() => {
          playSoftClick(audioMuted);
          toggleMiniMap(true);
        }}
        aria-label="Expand live radar mini-map"
        title="Click to expand map & teleport"
        className="glass-panel-warm group fixed right-3 top-14 z-30 w-[96px] overflow-hidden rounded-2xl p-1.5 text-left transition-transform hover:scale-[1.03] sm:right-6 sm:top-20 sm:w-[144px] sm:p-2"
      >
        <div className="relative aspect-square w-full overflow-hidden rounded-xl border border-amber-200/15 bg-[#0e1326]/90">
          {/* Tiny North compass marker */}
          <span className="pointer-events-none absolute left-1/2 top-0.5 z-10 -translate-x-1/2 text-[8px] font-bold tracking-wider text-amber-200/75 sm:text-[9px]">
            N
          </span>
          <IslandRadarSvg
            roverX={roverX}
            roverY={roverY}
            headingDeg={headingDeg}
            targetX={targetCoords ? targetCoords.x : null}
            targetY={targetCoords ? targetCoords.y : null}
            compact
            activeZone={activeZone}
            targetZone={targetZone}
            exploredProjects={exploredProjects}
          />
        </div>
        <div className="mt-1 flex items-center justify-between gap-1 px-0.5 sm:mt-1.5">
          <span className="truncate text-[9px] font-semibold text-amber-50/90 sm:text-[10px]">
            {currentLabel}
          </span>
          <Maximize2 className="h-2.5 w-2.5 shrink-0 text-amber-200/75 transition-transform group-hover:scale-110 sm:h-3 sm:w-3" />
        </div>
      </button>
    );
  }

  // Expanded Interactive Teleport Map
  return (
    <aside className="fixed right-3 top-14 z-40 w-72 sm:right-6 sm:top-16">
      <div className="glass-panel-warm rounded-2xl p-3.5">
        <div className="mb-2 flex items-center justify-between">
          <div>
            <h2 className="font-display text-xs font-semibold tracking-wide text-amber-50">
              Island Live Radar
            </h2>
            <p className="text-[10px] text-amber-50/60">Click any zone to autopilot there</p>
          </div>
          <button
            type="button"
            onClick={() => {
              playSoftClick(audioMuted);
              toggleMiniMap(false);
            }}
            className="rounded-full p-1 text-amber-50/60 hover:bg-white/10 hover:text-amber-50"
            aria-label="Collapse mini-map"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="relative h-56 w-full overflow-hidden rounded-xl border border-amber-200/15 bg-[#0e1326]/90">
          <span className="pointer-events-none absolute left-1/2 top-1 z-10 -translate-x-1/2 text-[9px] font-bold tracking-wider text-amber-200/75">
            N
          </span>
          <IslandRadarSvg
            roverX={roverX}
            roverY={roverY}
            headingDeg={headingDeg}
            targetX={targetCoords ? targetCoords.x : null}
            targetY={targetCoords ? targetCoords.y : null}
            compact={false}
            activeZone={activeZone}
            targetZone={targetZone}
            exploredProjects={exploredProjects}
          />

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
