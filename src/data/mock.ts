import type { CareEvent, Gear, Resort, RideDay } from './types';

export const resorts: Resort[] = [
  { id: 'snowshoe', name: 'Snowshoe Mountain', region: 'WV' },
  { id: 'beech', name: 'Beech Mountain', region: 'NC' },
  { id: 'sugar', name: 'Sugar Mountain', region: 'NC' },
  { id: 'wintergreen', name: 'Wintergreen', region: 'VA' },
  { id: 'killington', name: 'Killington', region: 'VT' },
];

export const mockGear: Gear[] = [
  { id: 'g1', type: 'board', brand: 'Burton', model: 'Custom 158', size: '158', price: 549, purchasedAt: '2025-11-10', priorDays: 28, estLifespanDays: 150 },
  { id: 'g2', type: 'bindings', brand: 'Union', model: 'Force', size: 'M', price: 279, purchasedAt: '2025-11-10', priorDays: 28, estLifespanDays: 175 },
  { id: 'g3', type: 'boots', brand: 'ThirtyTwo', model: 'Lashed', size: '10', price: 249, purchasedAt: '2023-12-01', priorDays: 82, estLifespanDays: 100 },
  { id: 'g4', type: 'goggles', brand: 'Oakley', model: 'Flight Deck', size: 'L', price: 210, purchasedAt: '2024-12-15', priorDays: 46, estLifespanDays: 120 },
];

/** 14 ride days this season, Nov 21 – Dec 4, 2026. */
export const mockRideDays: RideDay[] = Array.from({ length: 14 }, (_, i) => {
  const d = new Date(Date.UTC(2026, 10, 21 + i));
  return {
    id: `r${i + 1}`,
    date: d.toISOString().slice(0, 10),
    resortId: resorts[i % 3].id,
    conditions: (['groomers', 'powder', 'ice', 'park'] as const)[i % 4],
    gearIds: ['g1', 'g2', 'g3', 'g4'],
    source: 'manual',
  };
});

export const mockCare: CareEvent[] = [
  // Waxed after ride 8 (Nov 28) → 6 ride days since.
  { id: 'c1', gearId: 'g1', kind: 'wax', doneAt: '2026-11-28' },
  // Tuned after ride 3 (Nov 23) → 11 ride days since.
  { id: 'c2', gearId: 'g1', kind: 'tune', doneAt: '2026-11-23' },
];
