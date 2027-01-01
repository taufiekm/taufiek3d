import { visit } from './useVisits';
import { create } from 'zustand';
import { ZONE_BY_ID, type ProjectId, type ZoneId } from '../data/portfolioData';
import { playJournalUnlock } from '../utils/sound';

export type OverlayType = 'none' | ProjectId | 'observatory' | 'studio';

interface PortfolioState {
  mode: '3d' | 'direct';
  hasStarted: boolean;
  activeZone: ZoneId;
  hoveredZone: ZoneId | null;
  targetZone: ZoneId | null;
  openOverlay: OverlayType;
  caseStudyProject: ProjectId | null;
  exploredProjects: ProjectId[];
  journalOpen: boolean;
  miniMapOpen: boolean;
  audioMuted: boolean;
  highQuality: boolean;
  webglFailed: boolean;
  sceneReady: boolean;
  roverPos: [number, number, number];
  roverHeading: number;
  resetCounter: number;

  startExploring: () => void;
  setMode: (mode: '3d' | 'direct') => void;
  setActiveZone: (zone: ZoneId) => void;
  setHoveredZone: (zone: ZoneId | null) => void;
  navigateToZone: (zone: ZoneId, openAfterArrival?: boolean) => void;
  clearTargetZone: () => void;
  openZoneOverlay: (overlay: OverlayType) => void;
  closeOverlays: () => void;
  openCaseStudy: (project: ProjectId | null) => void;
  markExplored: (project: ProjectId) => void;
  toggleJournal: (force?: boolean) => void;
  toggleMiniMap: (force?: boolean) => void;
  toggleAudio: () => void;
  toggleHighQuality: () => void;
  setWebglFailed: (failed: boolean) => void;
  setSceneReady: (ready: boolean) => void;
  setRoverTelemetry: (pos: [number, number, number], heading: number) => void;
  exploreAgain: () => void;
  pendingOpenAfterArrival: boolean;
}

export const usePortfolioStore = create<PortfolioState>((set, get) => ({
  mode: '3d',
  hasStarted: false,
  activeZone: 'arrival',
  hoveredZone: null,
  targetZone: null,
  openOverlay: 'none',
  caseStudyProject: null,
  exploredProjects: [],
  journalOpen: false,
  miniMapOpen: false,
  audioMuted: false,
  highQuality: true,
  webglFailed: false,
  sceneReady: false,
  roverPos: [...ZONE_BY_ID.arrival.position] as [number, number, number],
  roverHeading: 0.35,
  resetCounter: 0,
  pendingOpenAfterArrival: false,

  startExploring: () => {
    visit('arrival');
    set({
      hasStarted: true,
      mode: '3d',
      activeZone: 'arrival',
      targetZone: 'hub',
      pendingOpenAfterArrival: false,
    });

  }, 
  setMode: (mode) =>
    set((state) => ({
      mode,
      journalOpen: false,
      miniMapOpen: mode === 'direct' ? false : state.miniMapOpen,
    })),

  setActiveZone: (zone) => set({ activeZone: zone }),

  setHoveredZone: (zone) => set({ hoveredZone: zone }),

  navigateToZone: (zone, openAfterArrival = false) =>
    set({
      mode: '3d',
      hasStarted: true,
      targetZone: zone,
      openOverlay: 'none',
      caseStudyProject: null,
      journalOpen: false,
      pendingOpenAfterArrival: openAfterArrival,
    }),

  clearTargetZone: () => set({ targetZone: null, pendingOpenAfterArrival: false }),

  openZoneOverlay: (overlay) => {
    set((state) => {
      const isNewProject =
        (overlay === 'trading' || overlay === 'booking' || overlay === 'pilot') &&
        !state.exploredProjects.includes(overlay);
      if (isNewProject) {
        playJournalUnlock(state.audioMuted);
      }
      const nextExplored = isNewProject
        ? [...state.exploredProjects, overlay as ProjectId]
        : state.exploredProjects;
      return {
        openOverlay: overlay,
        exploredProjects: nextExplored,
        journalOpen: false,
        caseStudyProject: null,
      };
    });
  },

  closeOverlays: () =>
    set({
      openOverlay: 'none',
      caseStudyProject: null,
      journalOpen: false,
    }),

  openCaseStudy: (project) => {
    set((state) => {
      if (!project) return { caseStudyProject: null };
      const isNew = !state.exploredProjects.includes(project);
      if (isNew) {
        playJournalUnlock(state.audioMuted);
      }
      const nextExplored = isNew
        ? [...state.exploredProjects, project]
        : state.exploredProjects;
      return {
        caseStudyProject: project,
        exploredProjects: nextExplored,
        journalOpen: false,
      };
    });
  },

  markExplored: (project) =>
    set((state) => ({
      exploredProjects: state.exploredProjects.includes(project)
        ? state.exploredProjects
        : [...state.exploredProjects, project],
    })),

  toggleJournal: (force) =>
    set((state) => ({
      journalOpen: typeof force === 'boolean' ? force : !state.journalOpen,
    })),

  toggleMiniMap: (force) =>
    set((state) => ({
      miniMapOpen: typeof force === 'boolean' ? force : !state.miniMapOpen,
    })),

  toggleAudio: () => set((state) => ({ audioMuted: !state.audioMuted })),

  toggleHighQuality: () => set((state) => ({ highQuality: !state.highQuality })),

  setWebglFailed: (failed) =>
    set({
      webglFailed: failed,
      mode: failed ? 'direct' : get().mode,
    }),

  setSceneReady: (ready) => set({ sceneReady: ready }),

  setRoverTelemetry: (pos, heading) => set({ roverPos: pos, roverHeading: heading }),

  exploreAgain: () =>
    set((state) => ({
      mode: '3d',
      hasStarted: true,
      openOverlay: 'none',
      caseStudyProject: null,
      journalOpen: false,
      targetZone: 'hub',
      activeZone: 'hub',
      pendingOpenAfterArrival: false,
      resetCounter: state.resetCounter + 1,
    })),
}));
