import type { CareEvent, CareKind, Gear, GearType, RideDay } from '@/data/types';

/** Ride days between care, for gear that needs it. Guardrails: wax every 5–7 days ridden. */
export const CARE_INTERVALS: Partial<Record<GearType, Partial<Record<CareKind, number>>>> = {
  board: { wax: 6, tune: 12 },
};

export const DEFAULT_LIFESPAN: Record<GearType, number> = {
  board: 150,
  bindings: 175,
  boots: 100,
  helmet: 250,
  goggles: 120,
  outerwear: 200,
};

export const GEAR_LABEL: Record<GearType, string> = {
  board: 'Board',
  bindings: 'Bindings',
  boots: 'Boots',
  helmet: 'Helmet',
  goggles: 'Goggles',
  outerwear: 'Outerwear',
};

export const GEAR_TYPES: GearType[] = ['board', 'bindings', 'boots', 'helmet', 'goggles', 'outerwear'];

export const CATEGORIES: { label: string; types: GearType[] }[] = [
  { label: 'Boards', types: ['board'] },
  { label: 'Bindings', types: ['bindings'] },
  { label: 'Boots', types: ['boots'] },
  { label: 'Outerwear', types: ['outerwear'] },
  { label: 'Accessories', types: ['helmet', 'goggles'] },
];

export const CARE_LABEL: Record<CareKind, string> = { wax: 'Wax', tune: 'Edge tune' };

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
  if (gear.retiredAt) return [];
  const intervals = CARE_INTERVALS[gear.type] ?? {};
  return (Object.keys(intervals) as CareKind[]).filter(
    (kind) => daysSinceCare(gear, kind, rideDays, care) >= (intervals[kind] ?? Infinity),
  );
}

export function lifeUsed(gear: Gear, rideDays: RideDay[]): number {
  return Math.min(1, daysUsed(gear, rideDays) / gear.estLifespanDays);
}

/** Heavily used or retired gear gets the quiet "Find a replacement" link. */
export function needsReplacement(gear: Gear, rideDays: RideDay[]): boolean {
  return Boolean(gear.retiredAt) || lifeUsed(gear, rideDays) >= 0.85;
}

export function gearName(gear: Gear): string {
  return `${gear.brand} ${gear.model}`;
}

/** Board, bindings and boots ridden most across the last 10 logged days. */
export function currentSetup(gear: Gear[], rideDays: RideDay[]): Partial<Record<'board' | 'bindings' | 'boots', Gear>> {
  const recent = [...rideDays].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 10);
  const pick = (type: 'board' | 'bindings' | 'boots') => {
    const options = gear.filter((g) => g.type === type && !g.retiredAt);
    if (options.length === 0) return undefined;
    const score = (g: Gear) => recent.filter((r) => r.gearIds.includes(g.id)).length * 1000 + daysUsed(g, rideDays);
    return [...options].sort((a, b) => score(b) - score(a))[0];
  };
  return { board: pick('board'), bindings: pick('bindings'), boots: pick('boots') };
}

/** Gear to pre-select when logging: the last day's setup, minus retired pieces. */
export function lastSetupIds(gear: Gear[], rideDays: RideDay[]): string[] {
  const active = new Set(gear.filter((g) => !g.retiredAt).map((g) => g.id));
  const last = [...rideDays].sort((a, b) => b.date.localeCompare(a.date))[0];
  const ids = last?.gearIds.filter((id) => active.has(id)) ?? [];
  if (ids.length > 0) return ids;
  const setup = currentSetup(gear, rideDays);
  return Object.values(setup).filter(Boolean).map((g) => g!.id);
}

// ---- Seasons (Sep–Aug) ----

export function seasonOf(iso: string): string {
  const [y, m] = iso.split('-').map(Number);
  const start = m >= 9 ? y : y - 1;
  return `${String(start % 100).padStart(2, '0')}/${String((start + 1) % 100).padStart(2, '0')}`;
}

export function seasonsIn(rideDays: RideDay[], today: string): string[] {
  const set = new Set(rideDays.map((r) => seasonOf(r.date)));
  set.add(seasonOf(today));
  return [...set].sort();
}

// ---- Dates ----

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
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

export function isValidISODate(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function money(n: number): string {
  return `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}
