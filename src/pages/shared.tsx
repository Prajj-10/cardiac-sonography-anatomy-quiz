import type { Diagram, RegionStats } from '../types';
import { masteryOf } from '../storage';
import { DiagramView } from '../components/DiagramView';

/** Share of every structure across these diagrams that is mastered. */
export function mastery(stats: Record<string, RegionStats>, diagrams: Diagram[]): number {
  let total = 0;
  let solid = 0;
  for (const d of diagrams) {
    const n = d.regions.length;
    total += n;
    solid += masteryOf(stats, d.id, d.regions.map((r) => r.id)) * n;
  }
  return total ? solid / total : 0;
}

export function diagramMastery(stats: Record<string, RegionStats>, d: Diagram): number {
  return masteryOf(stats, d.id, d.regions.map((r) => r.id));
}

/** A small, non-interactive picture of a diagram for cards. Echo views and
 *  scans sit on black, as they would on the machine. */
export function Thumb({ diagram }: { diagram: Diagram }) {
  return (
    <div className={`thumbwell${diagram.echo || diagram.image ? ' scan' : ''}`}>
      <DiagramView diagram={diagram} />
    </div>
  );
}
