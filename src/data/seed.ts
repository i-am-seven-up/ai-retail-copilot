import type { SeedData, SeedFragment } from './types';

const seedModules = import.meta.glob<{ seed: SeedFragment }>('./seeds/*.seed.ts', {
  eager: true,
});

const sortedEntries = Object.entries(seedModules).sort(([a], [b]) => a.localeCompare(b));

export const CURRENT_SEED_SIGNATURE = `v9:${sortedEntries.map(([key]) => key).join('|')}`;

function mergeById<T extends { id: string }>(base: T[], incoming?: T[]): T[] {
  if (!incoming || incoming.length === 0) return base;
  const map = new Map<string, T>();
  for (const item of base) {
    map.set(item.id, item);
  }
  for (const item of incoming) {
    map.set(item.id, item);
  }
  return Array.from(map.values());
}

function mergeBusinessSettings(
  base: SeedData['businessSettings'],
  incoming?: SeedData['businessSettings']
): SeedData['businessSettings'] {
  if (!incoming || incoming.length === 0) return base;
  const map = new Map<string, SeedData['businessSettings'][number]>();
  for (const item of base) map.set(item.workspaceId, item);
  for (const item of incoming) map.set(item.workspaceId, item);
  return Array.from(map.values());
}

export function buildInitialSeed(): SeedData {
  const result: SeedData = {
    workspaces: [],
    branches: [],
    personas: [],
    financeRecords: [],
    skus: [],
    proposals: [],
    tasks: [],
    sources: [],
    skuPairs: [],
    shifts: [],
    reports: [],
    activities: [],
    members: [],
    invitations: [],
    businessSettings: [],
    copilotThreads: [],
    savedInsights: [],
    evidences: [],
  };

  for (const [, mod] of sortedEntries) {
    const frag = mod.seed;
    if (!frag) continue;
    result.workspaces = mergeById(result.workspaces, frag.workspaces);
    result.branches = mergeById(result.branches, frag.branches);
    result.personas = mergeById(result.personas, frag.personas);
    result.financeRecords = mergeById(result.financeRecords, frag.financeRecords);
    result.skus = mergeById(result.skus, frag.skus);
    result.proposals = mergeById(result.proposals, frag.proposals);
    result.tasks = mergeById(result.tasks, frag.tasks);
    result.sources = mergeById(result.sources, frag.sources);
    result.skuPairs = mergeById(result.skuPairs, frag.skuPairs);
    result.shifts = mergeById(result.shifts, frag.shifts);
    result.reports = mergeById(result.reports, frag.reports);
    result.activities = mergeById(result.activities, frag.activities);
    result.members = mergeById(result.members, frag.members);
    result.invitations = mergeById(result.invitations, frag.invitations);
    result.businessSettings = mergeBusinessSettings(result.businessSettings, frag.businessSettings);
    result.copilotThreads = mergeById(result.copilotThreads, frag.copilotThreads);
    result.savedInsights = mergeById(result.savedInsights, frag.savedInsights);
    result.evidences = mergeById(result.evidences, frag.evidences);
  }

  return result;
}
