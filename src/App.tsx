import { ExplorationTracker } from './components/ui/ExplorationTracker';
import { useEffect, useRef } from 'react';
import { PortfolioCanvas } from './components/scene/PortfolioCanvas';
import { TopHud } from './components/ui/TopHud';
import { LoadingScreen } from './components/ui/LoadingScreen';
import { ArrivalOverlay } from './components/ui/ArrivalOverlay';
import { ControlsGuide } from './components/ui/ControlsGuide';
import { TouchControls } from './components/ui/TouchControls';
import { ZonePromptBar } from './components/ui/ZonePromptBar';
import { MiniMapWidget } from './components/ui/MiniMapWidget';
import { JourneyJournalModal } from './components/ui/JourneyJournalModal';
import { ProjectOverlayModal } from './components/ui/ProjectOverlayModal';
import { CaseStudyDrawer } from './components/ui/CaseStudyDrawer';
import { ObservatoryOverlay } from './components/ui/ObservatoryOverlay';
import { DesignerStudioOverlay } from './components/ui/DesignerStudioOverlay';
import { DirectPortfolioView } from './components/ui/DirectPortfolioView';
import { usePortfolioStore } from './store/usePortfolioStore';
import { ZONE_BY_ID } from './data/portfolioData';
import {
  initAutoAudioUnlock,
  playModalClose,
  playModalOpen,
  playSoftClick,
  setAmbientEnabled,
  setTabActive,
  updateRoverEngine,
} from './utils/sound';

export default function App() {
  const mode = usePortfolioStore((s) => s.mode);
  const audioMuted = usePortfolioStore((s) => s.audioMuted);
  const openOverlay = usePortfolioStore((s) => s.openOverlay);
  const journalOpen = usePortfolioStore((s) => s.journalOpen);
  const webglFailed = usePortfolioStore((s) => s.webglFailed);
  const closeOverlays = usePortfolioStore((s) => s.closeOverlays);
  const caseStudyProject = usePortfolioStore((s) => s.caseStudyProject);
  const openCaseStudy = usePortfolioStore((s) => s.openCaseStudy);
  const toggleMiniMap = usePortfolioStore((s) => s.toggleMiniMap);
  const prevModalOpenRef = useRef(false);

  // Auto-unlock audio on first user interaction and pause cleanly when switching tabs
  useEffect(() => {
    const cleanupUnlock = initAutoAudioUnlock(() => !usePortfolioStore.getState().audioMuted);

    const handleVisibility = () => {
      const visible = !document.hidden;
      setTabActive(visible, !usePortfolioStore.getState().audioMuted);
      if (!visible) {
        updateRoverEngine(0, false, false);
      }
    };
    const handlePageHide = () => {
      setTabActive(false, false);
      updateRoverEngine(0, false, false);
    };
    const handlePageShow = () => {
      setTabActive(!document.hidden, !usePortfolioStore.getState().audioMuted);
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('pageshow', handlePageShow);

    return () => {
      cleanupUnlock();
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('pageshow', handlePageShow);
    };
  }, []);

  // Sync cosmic ambient pad with mute toggle
  useEffect(() => {
    setAmbientEnabled(!audioMuted);
    if (audioMuted || mode !== '3d') {
      updateRoverEngine(0, false, false);
    }
  }, [audioMuted, mode]);

  // Soft upward/downward swells when overlays, journal, or case study drawer open/close
  useEffect(() => {
    const anyOpen = openOverlay !== 'none' || journalOpen || caseStudyProject !== null;
    if (anyOpen && !prevModalOpenRef.current) {
      playModalOpen(audioMuted);
    } else if (!anyOpen && prevModalOpenRef.current) {
      playModalClose(audioMuted);
    }
    prevModalOpenRef.current = anyOpen;
  }, [openOverlay, journalOpen, caseStudyProject, audioMuted]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (caseStudyProject) {
          openCaseStudy(null);
        } else {
          closeOverlays();
          toggleMiniMap(false);
        }
        return;
      }

      if (e.key.toLowerCase() === 'e' || e.key === 'Enter') {
        if (
          e.target instanceof HTMLInputElement ||
          e.target instanceof HTMLTextAreaElement ||
          e.target instanceof HTMLButtonElement ||
          e.target instanceof HTMLAnchorElement
        ) {
          return;
        }
        const state = usePortfolioStore.getState();
        if (
          state.mode === '3d' &&
          state.hasStarted &&
          state.openOverlay === 'none' &&
          !state.journalOpen &&
          !state.caseStudyProject
        ) {
          const zone = ZONE_BY_ID[state.hoveredZone || state.activeZone];
          if (zone && zone.interactiveOverlay !== 'none') {
            e.preventDefault();
            playSoftClick(state.audioMuted);
            state.openZoneOverlay(zone.interactiveOverlay);
          }
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [caseStudyProject, openCaseStudy, closeOverlays, toggleMiniMap]);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#0b0e1e]">
      {/* 3D Claymation Planet World */}
      {!webglFailed && mode === '3d' && <PortfolioCanvas />}

      {/* Direct Portfolio Mode (Dual-Path) */}
      <DirectPortfolioView />

      {/* Minimal Persistent HUD */}
      <TopHud />
      <ExplorationTracker />

      {/* Initial 3D Loading Screen */}
      <LoadingScreen />

      {/* 3D Arrival, Controls Guide (Desktop & Touch), Zone Prompt & Mini-Map */}
      <ArrivalOverlay />
      <ControlsGuide />
      <TouchControls />
      <ZonePromptBar />
      <MiniMapWidget />

      {/* Modals & Drawers shared across both modes */}
      <JourneyJournalModal />
      <ProjectOverlayModal />
      <ObservatoryOverlay />
      <DesignerStudioOverlay />
      <CaseStudyDrawer />
    </div>
  );
}
