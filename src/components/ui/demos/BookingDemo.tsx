import { useState } from 'react';
import { ArrowRight, Calendar, CheckCircle2, Clock, Info } from 'lucide-react';
import { BOOKING_DEMO_SERVICES, BOOKING_DEMO_SLOTS } from '../../../data/portfolioData';
import { usePortfolioStore } from '../../../store/usePortfolioStore';
import { playDemoSuccess, playSoftClick } from '../../../utils/sound';

interface BookingDemoProps {
  onCompleteOrSkip: () => void;
}

export function BookingDemo({ onCompleteOrSkip }: BookingDemoProps) {
  const audioMuted = usePortfolioStore((s) => s.audioMuted);
  const [serviceId, setServiceId] = useState(BOOKING_DEMO_SERVICES[0].id);
  const [slotId, setSlotId] = useState<string | null>(BOOKING_DEMO_SLOTS[0].id);
  const [step, setStep] = useState<'service' | 'slot' | 'review' | 'done'>('service');

  const selectedService =
    BOOKING_DEMO_SERVICES.find((s) => s.id === serviceId) || BOOKING_DEMO_SERVICES[0];
  const selectedSlot = BOOKING_DEMO_SLOTS.find((s) => s.id === slotId) || null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-300/20 bg-sky-400/[0.06] px-3 py-2 text-[11px] text-sky-100/90">
        <span className="flex items-center gap-1.5">
          <Info className="h-3.5 w-3.5 shrink-0 text-sky-300" />
          Simulated booking UX flow for booka. No real reservation or payment is processed.
        </span>
        <button
          type="button"
          onClick={onCompleteOrSkip}
          className="font-medium text-amber-200 hover:text-amber-100"
        >
          Skip to insight →
        </button>
      </div>

      {/* Stepper */}
      <div className="flex items-center gap-2 text-[11px]">
        {[
          { id: 'service', label: '1. Service' },
          { id: 'slot', label: '2. Time Slot' },
          { id: 'review', label: '3. Summary' },
          { id: 'done', label: '4. Confirmed' },
        ].map((item, idx) => {
          const order = ['service', 'slot', 'review', 'done'];
          const currentIdx = order.indexOf(step);
          const isActive = item.id === step;
          const isDone = idx < currentIdx;
          return (
            <div key={item.id} className="flex items-center gap-2">
              <span
                className={`rounded-full px-2.5 py-1 font-medium ${
                  isActive
                    ? 'bg-sky-300 text-[#121a2a]'
                    : isDone
                    ? 'bg-emerald-400/20 text-emerald-200'
                    : 'bg-white/[0.06] text-amber-50/50'
                }`}
              >
                {item.label}
              </span>
            </div>
          );
        })}
      </div>

      {step === 'service' && (
        <div className="space-y-2.5">
          {BOOKING_DEMO_SERVICES.map((svc) => {
            const active = svc.id === serviceId;
            return (
              <button
                key={svc.id}
                type="button"
                onClick={() => {
                  playSoftClick(audioMuted);
                  setServiceId(svc.id);
                }}
                className={`flex w-full items-start justify-between gap-3 rounded-2xl border p-3.5 text-left transition-all ${
                  active
                    ? 'border-sky-300/60 bg-sky-300/12'
                    : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.07]'
                }`}
              >
                <div>
                  <div className="font-display text-sm font-semibold text-amber-50">{svc.name}</div>
                  <p className="mt-1 text-xs text-amber-50/70">{svc.description}</p>
                </div>
                <div className="shrink-0 text-right text-[11px]">
                  <div className="font-medium text-sky-200">{svc.duration}</div>
                  <div className="text-amber-50/55">{svc.format}</div>
                </div>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setStep('slot')}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-300 px-4 py-2.5 text-xs font-semibold text-[#111927]"
          >
            <span>Continue to Available Times</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {step === 'slot' && (
        <div className="space-y-3">
          <div className="rounded-xl bg-white/[0.04] px-3 py-2 text-xs text-amber-50/80">
            Selected: <strong className="text-amber-50">{selectedService.name}</strong> ·{' '}
            {selectedService.duration}
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {BOOKING_DEMO_SLOTS.map((slot) => {
              const selected = slot.id === slotId;
              return (
                <button
                  key={slot.id}
                  type="button"
                  disabled={!slot.available}
                  onClick={() => {
                    playSoftClick(audioMuted);
                    setSlotId(slot.id);
                  }}
                  className={`rounded-xl border p-3 text-left transition-all ${
                    !slot.available
                      ? 'cursor-not-allowed border-white/5 bg-white/[0.02] opacity-45'
                      : selected
                      ? 'border-sky-300/70 bg-sky-300/15'
                      : 'border-white/10 bg-white/[0.04] hover:bg-white/[0.08]'
                  }`}
                >
                  <div className="flex items-center gap-1 text-[11px] text-amber-50/65">
                    <Calendar className="h-3 w-3" />
                    <span>{slot.day} {slot.date}</span>
                  </div>
                  <div className="mt-1 flex items-center gap-1 text-sm font-semibold text-amber-50">
                    <Clock className="h-3.5 w-3.5 text-sky-200" />
                    <span>{slot.time}</span>
                  </div>
                  <div className="mt-0.5 text-[10px]">
                    {slot.available ? (
                      <span className="text-emerald-300">Available</span>
                    ) : (
                      <span className="text-rose-200/80">Booked</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setStep('service')}
              className="rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-medium text-amber-50"
            >
              Back
            </button>
            <button
              type="button"
              disabled={!selectedSlot}
              onClick={() => setStep('review')}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-sky-300 px-4 py-2.5 text-xs font-semibold text-[#111927] disabled:opacity-40"
            >
              <span>Review Booking Summary</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {step === 'review' && selectedSlot && (
        <div className="rounded-2xl border border-sky-300/25 bg-white/[0.04] p-4">
          <h4 className="font-display text-base font-semibold text-amber-50">
            One uncluttered summary before you finish
          </h4>
          <div className="mt-3 space-y-2 text-xs">
            <div className="flex justify-between rounded-xl bg-white/[0.04] px-3 py-2.5">
              <span className="text-amber-50/60">Service</span>
              <span className="font-semibold text-amber-50">{selectedService.name}</span>
            </div>
            <div className="flex justify-between rounded-xl bg-white/[0.04] px-3 py-2.5">
              <span className="text-amber-50/60">Duration & Format</span>
              <span className="font-semibold text-amber-50">
                {selectedService.duration} · {selectedService.format}
              </span>
            </div>
            <div className="flex justify-between rounded-xl bg-white/[0.04] px-3 py-2.5">
              <span className="text-amber-50/60">Time Slot</span>
              <span className="font-semibold text-sky-200">
                {selectedSlot.day} {selectedSlot.date}, {selectedSlot.time}
              </span>
            </div>
          </div>

          <div className="mt-4 flex gap-2">
            <button
              type="button"
              onClick={() => setStep('slot')}
              className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-amber-50"
            >
              Change Time
            </button>
            <button
              type="button"
              onClick={() => {
                playDemoSuccess(audioMuted);
                setStep('done');
              }}
              className="flex-1 rounded-xl bg-sky-300 px-4 py-2 text-xs font-semibold text-[#111927]"
            >
              Confirm Simulated Booking
            </button>
          </div>
        </div>
      )}

      {step === 'done' && selectedSlot && (
        <div className="rounded-2xl border border-emerald-300/30 bg-emerald-400/[0.07] p-5">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-300" />
            <div>
              <h4 className="font-display text-base font-semibold text-emerald-100">
                Simulated reservation confirmed
              </h4>
              <p className="mt-1 text-xs leading-relaxed text-amber-50/80">
                <strong>{selectedService.name}</strong> for{' '}
                <strong>
                  {selectedSlot.day} {selectedSlot.date} at {selectedSlot.time}
                </strong>
                . Every detail stayed visible without forcing extra forms. (Demo only—no real appointment created.)
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={onCompleteOrSkip}
                  className="rounded-xl bg-amber-200 px-4 py-2 text-xs font-semibold text-[#161628]"
                >
                  Reveal Design Insight
                </button>
                <button
                  type="button"
                  onClick={() => setStep('service')}
                  className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-amber-50"
                >
                  Replay Flow
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
