import { useEffect, useState } from 'react';
import { ChevronDown, Gamepad2, Mouse, Move, ZoomIn } from 'lucide-react';
import { usePortfolioStore } from '../../store/usePortfolioStore';

export function ControlsGuide() {
  const mode = usePortfolioStore((s) => s.mode);
  const hasStarted = usePortfolioStore((s) => s.hasStarted);
  const openOverlay = usePortfolioStore((s) => s.openOverlay);
  const journalOpen = usePortfolioStore((s) => s.journalOpen);

  const [collapsed, setCollapsed] = useState(false);
  const [pressed, setPressed] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      setPressed((prev) => ({ ...prev, [e.key.toLowerCase()]: true }));
    };
    const onUp = (e: KeyboardEvent) => {
      setPressed((prev) => ({ ...prev, [e.key.toLowerCase()]: false }));
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, []);

  if (mode !== '3d' || !hasStarted || openOverlay !== 'none' || journalOpen) return null;

  const isW = Boolean(pressed['w'] || pressed['arrowup']);
  const isA = Boolean(pressed['a'] || pressed['arrowleft']);
  const isS = Boolean(pressed['s'] || pressed['arrowdown']);
  const isD = Boolean(pressed['d'] || pressed['arrowright']);
  const isShift = Boolean(pressed['shift']);
  const isE = Boolean(pressed['e']);

  const keyClass = (active: boolean) =>
    `flex h-7 w-7 items-center justify-center rounded-lg border text-[11px] font-bold transition-all duration-100 ${
      active
        ? 'scale-95 border-amber-200 bg-amber-200 text-[#151526] shadow-[0_0_12px_rgba(255,214,117,0.55)]'
        : 'border-white/20 bg-white/[0.08] text-amber-50'
    }`;

  if (collapsed) {
    return (
      <button
        type="button"
        onClick={() => setCollapsed(false)}
        className="glass-pill fixed bottom-4 left-4 z-30 flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium text-amber-50 shadow-glass transition-all hover:border-amber-200/50"
      >
        <Gamepad2 className="h-3.5 w-3.5 text-amber-200" />
        <span>Controls</span>
      </button>
    );
  }

  return (
    <aside
      aria-label="Controls guide"
      className="glass-panel fixed bottom-4 left-4 z-30 hidden w-56 rounded-2xl p-3.5 md:block"
    >
      <div className="mb-2.5 flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-amber-100">
          <Gamepad2 className="h-3.5 w-3.5 text-amber-200" />
          <span>Controls</span>
        </div>
        <button
          type="button"
          onClick={() => setCollapsed(true)}
          className="rounded-full p-1 text-amber-50/60 transition-colors hover:bg-white/10 hover:text-amber-50"
          aria-label="Minimize controls guide"
          title="Hide controls"
        >
          <ChevronDown className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Movement keycaps */}
      <div className="flex items-center gap-3">
        <div className="flex flex-col items-center gap-1">
          <div className={keyClass(isW)}>W</div>
          <div className="flex items-center gap-1">
            <div className={keyClass(isA)}>A</div>
            <div className={keyClass(isS)}>S</div>
            <div className={keyClass(isD)}>D</div>
          </div>
        </div>
        <div className="min-w-0 text-[11px] leading-snug">
          <div className="font-semibold text-amber-50">Move Rover</div>
          <div className="text-amber-50/60">or Arrow Keys</div>
          <div className="mt-1.5 flex items-center gap-1.5">
            <span
              className={`rounded-md border px-1.5 py-0.5 text-[10px] font-semibold transition-all ${
                isShift
                  ? 'border-amber-200 bg-amber-200 text-[#151526]'
                  : 'border-white/20 bg-white/[0.08] text-amber-100'
              }`}
            >
              Shift
            </span>
            <span className="text-[10px] text-amber-50/65">Boost</span>
          </div>
        </div>
      </div>

      {/* Divider */}
      <div className="my-2.5 border-t border-white/10" />

      {/* Camera & Autopilot */}
      <div className="space-y-1.5 text-[11px] text-amber-50/80">
        <div className="flex items-center gap-2">
          <Move className="h-3.5 w-3.5 shrink-0 text-amber-200" />
          <span>
            <strong className="text-amber-50">Click + Drag</strong> orbit camera
          </span>
        </div>
        <div className="flex items-center gap-2">
          <ZoomIn className="h-3.5 w-3.5 shrink-0 text-amber-200" />
          <span>
            <strong className="text-amber-50">Scroll</strong> zoom in / out
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Mouse className="h-3.5 w-3.5 shrink-0 text-cyan-200" />
          <span>
            <strong className="text-amber-50">Click zone / Map</strong> auto-fly
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border font-mono text-[10px] font-bold transition-all ${
              isE
                ? 'border-amber-200 bg-amber-200 text-[#151526] shadow-[0_0_10px_rgba(255,214,117,0.55)]'
                : 'border-white/20 bg-white/[0.08] text-amber-100'
            }`}
          >
            E
          </span>
          <span>Enter nearby zone</span>
        </div>
      </div>
    </aside>
  );
}
