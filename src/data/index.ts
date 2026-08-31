import type { Diagram } from '../types';
import { chestSection } from './chestSection';
import { fourChamber } from './fourChamber';
import { plax } from './plax';
import { psaxAortic } from './psaxAortic';

export const illustrated: Diagram[] = [chestSection, fourChamber, plax, psaxAortic];

// Views imported from the CAMUS dataset register themselves by being present.
// The folder is empty until you run scripts/import-camus.cjs, and an empty
// glob is not an error, so nothing here needs to change either way.
const scanModules = import.meta.glob('./scans/scan-*.ts', { eager: true }) as Record<
  string,
  Record<string, unknown>
>;

export const scans: Diagram[] = Object.keys(scanModules)
  .sort()
  .flatMap((file) => Object.values(scanModules[file]))
  .filter((value): value is Diagram =>
    !!value && typeof value === 'object' && 'regions' in value && 'viewBox' in value,
  );

export const diagrams: Diagram[] = [...illustrated, ...scans];

export function diagramById(id: string): Diagram | undefined {
  return diagrams.find((d) => d.id === id);
}
