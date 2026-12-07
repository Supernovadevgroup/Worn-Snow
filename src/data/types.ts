export type GearType = 'board' | 'bindings' | 'boots' | 'goggles' | 'outerwear';

export type Gear = {
  id: string;
  type: GearType;
  brand: string;
  model: string;
  size?: string;
  price?: number;
  purchasedAt?: string; // YYYY-MM-DD
  /** Days ridden before the gear was added to the app. */
  priorDays: number;
  estLifespanDays: number;
  retiredAt?: string;
};

export type Conditions = 'powder' | 'groomers' | 'ice' | 'park';

export type RideDay = {
  id: string;
  date: string; // YYYY-MM-DD
  resortId: string;
  conditions?: Conditions;
  gearIds: string[];
  source: 'manual' | 'health' | 'strava';
};

export type CareKind = 'wax' | 'tune';

export type CareEvent = {
  id: string;
  gearId: string;
  kind: CareKind;
  doneAt: string; // YYYY-MM-DD
};

export type Resort = {
  id: string;
  name: string;
  region: string;
};
