import { useState } from 'react';
import { ArrowRight, Award, CheckCircle2, Info } from 'lucide-react';
import { PILOT_DEMO_MODULES } from '../../../data/portfolioData';
import { usePortfolioStore } from '../../../store/usePortfolioStore';
import { playDemoSuccess, playSoftClick } from '../../../utils/sound';

interface PilotLearningDemoProps {
  onCompleteOrSkip: () => void;
}

export function PilotLearningDemo({ onCompleteOrSkip }: PilotLearningDemoProps) {
  const audioMuted = usePortfolioStore((s) => s.audioMuted);
  const [selectedId, setSelectedId] = useState(PILOT_DEMO_MODULES[0].id);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [completedIds, setCompletedIds] = useState<string[]>([]);

  const activeModule =
    PILOT_DEMO_MODULES.find((m) => m.id === selectedId) || PILOT_DEMO_MODULES[0];
  const chosenOpt = activeModule.question.options.find((o) => o.id === selectedAnswer);
  const progressPct = Math.round(((1 + completedIds.length) / 4) * 100);

  const handleAnswer = (optId: string) => {
    setSelectedAnswer(optId);
    const chosen = activeModule.question.options.find((o) => o.id === optId);
    if (chosen?.isBest) {
      playDemoSuccess(audioMuted);
    } else {
      playSoftClick(audioMuted);
    }
    if (!completedIds.includes(activeModule.id)) {
      setCompletedIds((prev) => [...prev, activeModule.id]);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-300/20 bg-rose-400/[0.06] px-3 py-2 text-[11px] text-rose-100/90">
        <span className="flex items-center gap-1.5">
          <Info className="h-3.5 w-3.5 shrink-0 text-rose-300" />
          Learning app UX demo only—not official flight training or aviation guidance.
        </span>
        <button
          type="button"
          onClick={onCompleteOrSkip}
          className="font-medium text-amber-200 hover:text-amber-100"
        >
          Skip to insight →
        </button>
      </div>

      {/* Progress Dashboard Strip */}
      <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-amber-50">Track Progress (Simulated LMS)</span>
          <span className="font-semibold text-amber-200">{progressPct}%</span>
        </div>
        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-rose-300 via-amber-200 to-emerald-300 transition-all duration-500"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-5">
        {/* Module selector */}
        <div className="space-y-2 md:col-span-2">
          <div className="text-[11px] font-medium text-amber-50/70">1. Pick a sample module</div>
          {PILOT_DEMO_MODULES.map((mod) => {
            const selected = mod.id === activeModule.id;
            const done = completedIds.includes(mod.id);
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => {
                  setSelectedId(mod.id);
                  setSelectedAnswer(null);
                }}
                className={`w-full rounded-2xl border p-3 text-left transition-all ${
                  selected
                    ? 'border-rose-300/60 bg-rose-400/12'
                    : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.07]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[10px]">
                  <span className="font-medium text-amber-200">{mod.code}</span>
                  {done ? (
                    <span className="inline-flex items-center gap-1 text-emerald-300">
                      <CheckCircle2 className="h-3 w-3" /> Checked
                    </span>
                  ) : (
                    <span className="text-amber-50/55">{mod.duration}</span>
                  )}
                </div>
                <div className="mt-1 text-xs font-semibold text-amber-50">{mod.title}</div>
              </button>
            );
          })}
        </div>

        {/* Checkpoint question card */}
        <div className="rounded-2xl border border-white/12 bg-white/[0.04] p-4 md:col-span-3">
          <div className="text-[10px] uppercase tracking-wider text-rose-200/80">
            2. Sample Checkpoint · {activeModule.code}
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-amber-50/75">
            {activeModule.description}
          </p>

          <h4 className="mt-3 font-display text-sm font-semibold text-amber-50">
            {activeModule.question.prompt}
          </h4>

          <div className="mt-3 space-y-2">
            {activeModule.question.options.map((opt) => {
              const picked = selectedAnswer === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleAnswer(opt.id)}
                  className={`w-full rounded-xl border px-3 py-2.5 text-left text-xs transition-all ${
                    picked
                      ? opt.isBest
                        ? 'border-emerald-300/60 bg-emerald-400/15 text-emerald-100'
                        : 'border-amber-300/60 bg-amber-300/12 text-amber-100'
                      : 'border-white/10 bg-white/[0.03] text-amber-50/85 hover:bg-white/[0.08]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {chosenOpt && (
            <div className="mt-3 rounded-xl border border-white/10 bg-[#0d1224]/75 p-3">
              <div className="flex items-start gap-2">
                <Award className="mt-0.5 h-4 w-4 shrink-0 text-amber-200" />
                <div className="text-xs leading-relaxed text-amber-50/90">
                  <div>{chosenOpt.feedback}</div>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2">
                    <span className="text-[11px] text-amber-200">
                      Recommended next step: <strong>{activeModule.nextStepNote}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={onCompleteOrSkip}
                      className="inline-flex items-center gap-1 rounded-full bg-amber-200 px-3 py-1 text-[11px] font-semibold text-[#171628]"
                    >
                      <span>Insight</span>
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
