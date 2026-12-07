import type { CareEvent, Gear, RideDay } from './types';

/** Sample locker loaded into empty accounts via "Load sample gear". */
export const mockGear: Gear[] = [
  { id: 'g1', type: 'board', brand: 'Burton', model: 'Custom', size: '157W', modelYear: 2025, waist: '262 mm', flex: 6, profile: 'Camber', price: 599.95, purchasedAt: '2025-11-10', priorDays: 28, estLifespanDays: 150 },
  { id: 'g5', type: 'board', brand: 'Jones', model: 'Storm Chaser', size: '154', modelYear: 2024, waist: '258 mm', flex: 7, profile: 'Directional rocker/camber', price: 649.95, purchasedAt: '2024-01-20', priorDays: 19, estLifespanDays: 150 },
  { id: 'g2', type: 'bindings', brand: 'Union', model: 'Force', size: 'M', modelYear: 2025, flex: 6, price: 279.95, purchasedAt: '2025-11-10', priorDays: 28, estLifespanDays: 175 },
  { id: 'g3', type: 'boots', brand: 'ThirtyTwo', model: 'Lashed Double BOA', size: '10.5', modelYear: 2023, flex: 6, price: 349.95, purchasedAt: '2023-12-01', priorDays: 82, estLifespanDays: 100 },
  { id: 'g4', type: 'goggles', brand: 'Smith', model: 'I/O MAG', size: 'M', modelYear: 2024, price: 280, purchasedAt: '2024-12-15', priorDays: 46, estLifespanDays: 120 },
  { id: 'g6', type: 'helmet', brand: 'Giro', model: 'Ledge MIPS', size: 'L', modelYear: 2023, price: 99.95, purchasedAt: '2023-12-01', priorDays: 82, estLifespanDays: 250 },
  { id: 'g7', type: 'outerwear', brand: 'Volcom', model: 'L Gore-Tex Jacket', size: 'L', modelYear: 2022, price: 459.95, purchasedAt: '2022-11-25', priorDays: 95, estLifespanDays: 200 },
];

const RESORT_CYCLE = ['snowshoe', 'snowshoe', 'beech', 'sugar', 'snowshoe', 'wintergreen'];
const CONDITION_CYCLE = ['groomers', 'powder', 'ice', 'groomers', 'park', 'slush'] as const;

/** 14 ride days this season, Nov 21 – Dec 4, 2026, on the main setup. */
export const mockRideDays: RideDay[] = Array.from({ length: 14 }, (_, i) => {
  const d = new Date(Date.UTC(2026, 10, 21 + i));
  return {
    id: `r${i + 1}`,
    date: d.toISOString().slice(0, 10),
    resortId: RESORT_CYCLE[i % RESORT_CYCLE.length],
    conditions: CONDITION_CYCLE[i % CONDITION_CYCLE.length],
    notes: i === 1 ? '8 inches overnight. Rode the trees off Western Territory.' : undefined,
    gearIds: i === 1 ? ['g5', 'g2', 'g3', 'g4', 'g6', 'g7'] : ['g1', 'g2', 'g3', 'g4', 'g6', 'g7'],
    source: 'manual',
  };
});

export const mockCare: CareEvent[] = [
  { id: 'c1', gearId: 'g1', kind: 'wax', doneAt: '2026-11-28' },
  { id: 'c2', gearId: 'g1', kind: 'tune', doneAt: '2026-11-23' },
];
