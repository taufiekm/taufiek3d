import { useEffect, useState } from 'react';
import { Check, ChevronDown, ArrowRight } from 'lucide-react';
import { ZONES } from '../../data/portfolioData';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import { useVisits } from '../../store/useVisits';
import { playSoftClick } from '../../utils/sound';

export function ExplorationTracker() {
  const visits = useVisits();
  const done = visits.length === ZONES.length;
  const visible = usePortfolioStore(s => s.hasStarted && s.mode === '3d' &&
    !s.journalOpen && s.openOverlay === 'none' && !s.miniMapOpen && !s.webglFailed);
  const active = usePortfolioStore(s => s.activeZone);
  const target = usePortfolioStore(s => s.targetZone);
  const [expanded, setExpanded] = useState(() => !done && innerWidth >= 768 && innerHeight >= 560);
  useEffect(() => {
    if (!done) return;
    const timer = setTimeout(() => setExpanded(false), 2000);
    return () => clearTimeout(timer);
  }, [done]);
  if (!visible) return null;
  return (
    <nav aria-label="Island exploration" className="island-nav">
      <button type="button" className="island-title" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
        {done ? 'Island explored' : 'Explore the island'}
        <span aria-live="polite">{String(visits.length).padStart(2,'0')} / {String(ZONES.length).padStart(2,'0')}</span>
        <ChevronDown size={13} className={expanded ? 'rotate-180' : ''} />
      </button>
      {expanded && <ol>
        {ZONES.map(z => {
          const visited = visits.includes(z.id);
          const current = z.id === active && !target;
          const flying = z.id === target;
          return <li key={z.id}>
            <button type="button" aria-current={current ? 'location' : undefined}
              data-flight={flying} data-visited={visited} onClick={() => {
                const state = usePortfolioStore.getState();
                playSoftClick(state.audioMuted);
                state.navigateToZone(z.id);
                if (innerWidth < 768 || innerHeight < 560) setExpanded(false);
              }}>
              <span className="island-mark">{visited && <Check size={14} strokeWidth={2.6}/>}</span>
              {z.id === 'studio' ? 'Designer Studio' : z.id === 'pilot' ? '14DAYPILOT' : z.shortLabel}
              <span className="sr-only">{flying ? 'Flying to' : visited ? 'Visited' : 'Unvisited'}</span>
              <ArrowRight size={13} className="island-arrow" />
            </button>
          </li>;
        })}
      </ol>}
    </nav>
  );
}
