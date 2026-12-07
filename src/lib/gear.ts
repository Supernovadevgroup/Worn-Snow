import type { CareEvent, CareKind, Gear, GearType, RideDay } from '@/data/types';

/** Ride days between care, for gear that needs it. Placeholders to validate with riders. */
export const CARE_INTERVALS: Partial<Record<GearType, Partial<Record<CareKind, number>>>> = {
  board: { wax: 6, tune: 12 },
};

export const DEFAULT_LIFESPAN: Record<GearType, number> = {
  board: 150,
  bindings: 175,
  boots: 100,
  goggles: 120,
  outerwear: 150,
};

export const GEAR_LABEL: Record<GearType, string> = {
  board: 'Board',
  bindings: 'Bindings',
  boots: 'Boots',
  goggles: 'Goggles',
  outerwear: 'Outerwear',
};

export type GearStatus = 'good' | 'care' | 'replace';

export function loggedDays(gear: Gear, rideDays: RideDay[]): number {
  return rideDays.filter((r) => r.gearIds.includes(gear.id)).length;
}

export function daysUsed(gear: Gear, rideDays: RideDay[]): number {
  return gear.priorDays + loggedDays(gear, rideDays);
}

export function lastCare(gear: Gear, kind: CareKind, care: CareEvent[]): CareEvent | undefined {
  return care
    .filter((c) => c.gearId === gear.id && c.kind === kind)
    .sort((a, b) => b.doneAt.localeCompare(a.doneAt))[0];
}

/** Ride days on this gear since the last care of this kind (or since it was added, if never done). */
export function daysSinceCare(gear: Gear, kind: CareKind, rideDays: RideDay[], care: CareEvent[]): number {
  const last = lastCare(gear, kind, care);
  return rideDays.filter((r) => r.gearIds.includes(gear.id) && (!last || r.date > last.doneAt)).length;
}

export function careDue(gear: Gear, rideDays: RideDay[], care: CareEvent[]): CareKind[] {
  const intervals = CARE_INTERVALS[gear.type] ?? {};
  return (Object.keys(intervals) as CareKind[]).filter(
    (kind) => daysSinceCare(gear, kind, rideDays, care) >= (intervals[kind] ?? Infinity),
  );
}

export function lifeUsed(gear: Gear, rideDays: RideDay[]): number {
  return Math.min(1, daysUsed(gear, rideDays) / gear.estLifespanDays);
}

export function status(gear: Gear, rideDays: RideDay[], care: CareEvent[]): GearStatus {
  if (lifeUsed(gear, rideDays) >= 0.9) return 'replace';
  if (careDue(gear, rideDays, care).length > 0) return 'care';
  return 'good';
}

export function costPerDay(gear: Gear, rideDays: RideDay[]): number | undefined {
  const used = daysUsed(gear, rideDays);
  if (!gear.price || used === 0) return undefined;
  return gear.price / used;
}

export function gearName(gear: Gear): string {
  return `${gear.brand} ${gear.model}`;
}

export function todayISO(): string {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

export function formatDate(iso: string, opts: Intl.DateTimeFormatOptions = { weekday: 'short', month: 'short', day: 'numeric' }): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', opts);
}

export function shiftDate(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

/**
 * Evo search link for replacement gear.
 * TODO: wrap in the AvantLink affiliate deep link once approved. URL format not yet verified.
 */
export function evoSearchUrl(query: string): string {
  return `https://www.evo.com/search?q=${encodeURIComponent(query)}`;
}
