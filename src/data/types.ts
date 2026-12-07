export type GearType = 'board' | 'bindings' | 'boots' | 'helmet' | 'goggles' | 'outerwear';

export type Gear = {
  id: string;
  type: GearType;
  brand: string;
  model: string;
  size?: string;
  modelYear?: number;
  waist?: string;
  flex?: number;
  profile?: string;
  price?: number;
  purchasedAt?: string; // YYYY-MM-DD
  /** Days ridden before the gear was added to the app. */
  priorDays: number;
  estLifespanDays: number;
  retiredAt?: string;
  notes?: string;
  photoPath?: string;
  /** Signed URL for the photo, filled in by the store. */
  photoUrl?: string;
  /** Catalog product this gear was picked from, if any. */
  catalogProductId?: string;
};

export type CatalogProduct = {
  id: string;
  source: 'sample' | 'avantlink';
  type: GearType;
  brand: string;
  model: string;
  modelYear?: number;
  sizes: string[];
  /** Per-size specs, e.g. { '157W': { waist: '262 mm' } }. */
  sizeSpecs: Record<string, { waist?: string }>;
  flex?: number;
  profile?: string;
  shape?: string;
  terrain?: string;
  imageUrl?: string;
};

export type Conditions = 'powder' | 'groomers' | 'ice' | 'slush' | 'park';

export type RideDay = {
  id: string;
  date: string; // YYYY-MM-DD
  resortId: string;
  conditions?: Conditions;
  notes?: string;
  gearIds: string[];
  source: 'manual' | 'health' | 'strava';
  /** Saved on this phone, not yet synced. */
  pending?: boolean;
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
