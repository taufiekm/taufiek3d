import { create } from 'zustand';
import { ZONES, type ZoneId } from '../data/portfolioData';

const key = 'taufiek3d.visits.v1';
function read(): ZoneId[] {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || '[]');
    if (Array.isArray(saved)) return ZONES.map(z=>z.id).filter(id=>saved.includes(id));
  } catch { /* Storage may be disabled. */ }
  return [];
}

export const useVisits = create<ZoneId[]>(read);
export function visit(id: ZoneId) {
  const previous = useVisits.getState();
  if (previous.includes(id)) return;
  const next = [...previous, id];
  useVisits.setState(next, true);
  try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* Session only. */ }
}
