import { useRef, useState } from 'react';
import { Zap } from 'lucide-react';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import { touchInput } from '../../utils/touchInput';

const MAX_RADIUS = 32;

export function TouchControls() {
  const mode = usePortfolioStore((s) => s.mode);
  const hasStarted = usePortfolioStore((s) => s.hasStarted);
  const openOverlay = usePortfolioStore((s) => s.openOverlay);
  const journalOpen = usePortfolioStore((s) => s.journalOpen);
  const miniMapOpen = usePortfolioStore((s) => s.miniMapOpen);

  const baseRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [boosting, setBoosting] = useState(false);

  if (mode !== '3d' || !hasStarted || openOverlay !== 'none' || journalOpen || miniMapOpen) {
    return null;
  }

  const updateFromClient = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, MAX_RADIUS);
    const angle = Math.atan2(dy, dx);
    const kx = Math.cos(angle) * clamped;
    const ky = Math.sin(angle) * clamped;

    setKnob({ x: kx, y: ky });
    touchInput.right = kx / MAX_RADIUS;
    touchInput.forward = -ky / MAX_RADIUS;
  };

  const resetStick = () => {
    pointerIdRef.current = null;
    setKnob({ x: 0, y: 0 });
    touchInput.forward = 0;
    touchInput.right = 0;
  };

  return (
    <div
      className="fixed bottom-4 left-4 z-30 flex items-end gap-3 md:hidden"
      onTouchStart={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
    >
      {/* Virtual thumb joystick */}
      <div
        ref={baseRef}
        role="application"
        aria-label="Touch steering joystick"
        onPointerDown={(e) => {
          e.stopPropagation();
          e.currentTarget.setPointerCapture(e.pointerId);
          pointerIdRef.current = e.pointerId;
          updateFromClient(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (pointerIdRef.current !== e.pointerId) return;
          e.stopPropagation();
          updateFromClient(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (pointerIdRef.current !== e.pointerId) return;
          resetStick();
        }}
        onPointerCancel={resetStick}
        className="glass-pill relative flex h-24 w-24 touch-none select-none items-center justify-center rounded-full shadow-glass"
      >
        {/* Subtle cardinal direction ticks */}
        <span className="pointer-events-none absolute top-2 h-1.5 w-1.5 rounded-full bg-amber-200/40" />
        <span className="pointer-events-none absolute bottom-2 h-1.5 w-1.5 rounded-full bg-amber-200/40" />
        <span className="pointer-events-none absolute left-2 h-1.5 w-1.5 rounded-full bg-amber-200/40" />
        <span className="pointer-events-none absolute right-2 h-1.5 w-1.5 rounded-full bg-amber-200/40" />

        {/* Thumb knob */}
        <div
          style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
          className="pointer-events-none h-10 w-10 rounded-full border border-amber-100/60 bg-gradient-to-br from-amber-200 to-amber-300 shadow-glow transition-transform duration-75"
        />
      </div>

      {/* Hold-to-boost button */}
      <button
        type="button"
        aria-label="Boost speed"
        onPointerDown={(e) => {
          e.stopPropagation();
          setBoosting(true);
          touchInput.boost = true;
        }}
        onPointerUp={() => {
          setBoosting(false);
          touchInput.boost = false;
        }}
        onPointerLeave={() => {
          setBoosting(false);
          touchInput.boost = false;
        }}
        onPointerCancel={() => {
          setBoosting(false);
          touchInput.boost = false;
        }}
        className={`glass-pill flex h-12 w-12 touch-none select-none items-center justify-center rounded-full transition-all ${
          boosting
            ? 'scale-95 border-amber-200 bg-amber-200 text-[#151526] shadow-glow'
            : 'text-amber-200'
        }`}
      >
        <Zap className="h-5 w-5" />
      </button>
    </div>
  );
}
