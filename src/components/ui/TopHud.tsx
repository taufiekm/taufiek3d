import { BookOpen, Compass, Layers, Map, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { SITE_META } from '../../data/portfolioData';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import {
  playArrivalChime,
  playSoftClick,
  setAmbientEnabled,
  unlockAudio,
} from '../../utils/sound';

export function TopHud() {
  const mode = usePortfolioStore((s) => s.mode);
  const setMode = usePortfolioStore((s) => s.setMode);
  const exploredCount = usePortfolioStore((s) => s.exploredProjects.length);
  const toggleJournal = usePortfolioStore((s) => s.toggleJournal);
  const journalOpen = usePortfolioStore((s) => s.journalOpen);
  const toggleMiniMap = usePortfolioStore((s) => s.toggleMiniMap);
  const miniMapOpen = usePortfolioStore((s) => s.miniMapOpen);
  const audioMuted = usePortfolioStore((s) => s.audioMuted);
  const toggleAudio = usePortfolioStore((s) => s.toggleAudio);
  const highQuality = usePortfolioStore((s) => s.highQuality);
  const toggleHighQuality = usePortfolioStore((s) => s.toggleHighQuality);
  const webglFailed = usePortfolioStore((s) => s.webglFailed);

  return (
    <header className="pointer-events-none fixed left-0 right-0 top-0 z-40 flex items-center justify-between gap-2 px-3 py-2.5 sm:gap-3 sm:px-6 sm:py-4">
      {/* Left: Title + Dual-Path Switch */}
      <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-3">
        <div className="glass-pill hidden items-center gap-2.5 rounded-full px-3.5 py-2 shadow-glass sm:flex">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-300/20 text-amber-200">
            <Compass className="h-3.5 w-3.5" />
          </span>
          <span className="font-display text-xs font-semibold tracking-wide text-amber-50">
            {SITE_META.title}
          </span>
        </div>

        <div className="glass-pill flex items-center rounded-full p-0.5 shadow-glass sm:p-1" role="group" aria-label="View mode">
          <button
            type="button"
            disabled={webglFailed}
            onClick={() => {
              playSoftClick(audioMuted);
              setMode('3d');
            }}
            className={`rounded-full px-2.5 py-1.5 text-[11px] font-medium transition-all sm:px-3 ${
              mode === '3d'
                ? 'bg-amber-200 text-[#151526] shadow-sm'
                : 'text-amber-50/75 hover:text-amber-50 disabled:cursor-not-allowed disabled:opacity-40'
            }`}
          >
            <span className="sm:hidden">3D</span>
            <span className="hidden sm:inline">Interactive 3D</span>
          </button>
          <button
            type="button"
            onClick={() => {
              playSoftClick(audioMuted);
              setMode('direct');
            }}
            className={`flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-medium transition-all sm:px-3 ${
              mode === 'direct'
                ? 'bg-amber-200 text-[#151526] shadow-sm'
                : 'text-amber-50/75 hover:text-amber-50'
            }`}
          >
            <Layers className="h-3 w-3" />
            <span className="sm:hidden">List</span>
            <span className="hidden sm:inline">Direct Portfolio</span>
          </button>
        </div>
      </div>

      {/* Right: Journal, Mini-Map, Audio */}
      <div className="pointer-events-auto flex items-center gap-2">
        <button
          type="button"
          onClick={() => {
            playSoftClick(audioMuted);
            toggleJournal();
          }}
          className={`glass-pill flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium transition-all hover:border-amber-200/50 ${
            journalOpen ? 'border-amber-200/60 bg-amber-300/20 text-amber-100' : 'text-amber-50/90'
          }`}
        >
          <BookOpen className="h-3.5 w-3.5 text-amber-200" />
          <span className="hidden sm:inline">Journal</span>
          <span className="rounded-full bg-amber-200/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-100">
            {exploredCount}/3
          </span>
        </button>

        {mode === '3d' && (
          <button
            type="button"
            onClick={() => {
              playSoftClick(audioMuted);
              toggleMiniMap();
            }}
            className={`glass-pill flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium transition-all hover:border-amber-200/50 ${
              miniMapOpen ? 'border-amber-200/60 bg-amber-300/20 text-amber-100' : 'text-amber-50/90'
            }`}
            title="Mini-Map & Teleport"
          >
            <Map className="h-3.5 w-3.5 text-amber-200" />
            <span className="hidden md:inline">Map</span>
          </button>
        )}

        {mode === '3d' && (
          <button
            type="button"
            onClick={() => {
              playSoftClick(audioMuted);
              toggleHighQuality();
            }}
            className={`glass-pill flex h-9 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium transition-all hover:border-amber-200/50 sm:px-3 ${
              highQuality ? 'border-amber-200/45 text-amber-100' : 'text-amber-50/60'
            }`}
            title={highQuality ? 'High FX active (AO + Bloom + Vignette)' : 'Smooth mode (click to enable High FX)'}
          >
            <Sparkles className={`h-3.5 w-3.5 ${highQuality ? 'text-amber-200' : 'opacity-60'}`} />
            <span className="hidden lg:inline">{highQuality ? 'High FX' : 'Smooth'}</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            const willUnmute = audioMuted;
            toggleAudio();
            if (willUnmute) {
              unlockAudio(true);
              playArrivalChime(false);
            } else {
              setAmbientEnabled(false);
            }
          }}
          className={`glass-pill flex h-9 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium transition-all hover:border-amber-200/50 sm:px-3 ${
            audioMuted
              ? 'text-amber-50/75'
              : 'border-amber-200/55 bg-amber-300/15 text-amber-100 shadow-glow'
          }`}
          aria-label={audioMuted ? 'Unmute space ambient and sound FX' : 'Mute sounds'}
          title={
            audioMuted
              ? 'Sound off (click to enable space music & SFX)'
              : 'Sound on — auto-pauses when you switch tabs (click to mute)'
          }
        >
          {audioMuted ? (
            <VolumeX className="h-4 w-4 opacity-75" />
          ) : (
            <Volume2 className="h-4 w-4 text-amber-200" />
          )}
          <span className="hidden lg:inline">{audioMuted ? 'Sound' : 'SFX On'}</span>
        </button>
      </div>
    </header>
  );
}
