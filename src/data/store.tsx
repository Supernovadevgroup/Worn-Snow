import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { mockCare, mockGear, mockRideDays } from './mock';
import type { CareEvent, CareKind, Conditions, Gear, GearType, Resort, RideDay } from './types';
import { todayISO } from '@/lib/gear';
import { supabase } from '@/lib/supabase';

type Status = 'loading' | 'ready' | 'error';

type Store = {
  status: Status;
  error: string | null;
  resorts: Resort[];
  gear: Gear[];
  rideDays: RideDay[];
  care: CareEvent[];
  addGear: (g: Omit<Gear, 'id'>) => Promise<Gear>;
  addRideDay: (r: Omit<RideDay, 'id' | 'source'>) => Promise<void>;
  markCare: (gearId: string, kind: CareKind) => Promise<void>;
  loadSample: () => Promise<void>;
  retry: () => void;
};

const StoreContext = createContext<Store | null>(null);

// ---- Row mapping (snake_case DB ↔ camelCase app) ----

type GearRow = {
  id: string;
  type: GearType;
  brand: string;
  model: string;
  size: string | null;
  price: number | string | null;
  purchased_at: string | null;
  prior_days: number;
  est_lifespan_days: number;
  retired_at: string | null;
};

type RideDayRow = {
  id: string;
  date: string;
  resort_id: string | null;
  conditions: Conditions | null;
  source: RideDay['source'];
  ride_day_gear: { gear_id: string }[];
};

type CareRow = { id: string; gear_id: string; kind: CareKind; done_at: string };

const fromGear = (r: GearRow): Gear => ({
  id: r.id,
  type: r.type,
  brand: r.brand,
  model: r.model,
  size: r.size ?? undefined,
  price: r.price == null ? undefined : Number(r.price),
  purchasedAt: r.purchased_at ?? undefined,
  priorDays: r.prior_days,
  estLifespanDays: r.est_lifespan_days,
  retiredAt: r.retired_at ?? undefined,
});

const toGear = (g: Omit<Gear, 'id'>) => ({
  type: g.type,
  brand: g.brand,
  model: g.model,
  size: g.size ?? null,
  price: g.price ?? null,
  purchased_at: g.purchasedAt ?? null,
  prior_days: g.priorDays,
  est_lifespan_days: g.estLifespanDays,
  retired_at: g.retiredAt ?? null,
});

const fromRideDay = (r: RideDayRow): RideDay => ({
  id: r.id,
  date: r.date,
  resortId: r.resort_id ?? '',
  conditions: r.conditions ?? undefined,
  source: r.source,
  gearIds: r.ride_day_gear.map((x) => x.gear_id),
});

const fromCare = (r: CareRow): CareEvent => ({ id: r.id, gearId: r.gear_id, kind: r.kind, doneAt: r.done_at });

const RIDE_DAY_SELECT = 'id, date, resort_id, conditions, source, ride_day_gear(gear_id)';

function fail(error: { message: string } | null): asserts error is null {
  if (error) throw new Error(error.message);
}

// ---- Provider ----

export function StoreProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>('loading');
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [resorts, setResorts] = useState<Resort[]>([]);
  const [gear, setGear] = useState<Gear[]>([]);
  const [rideDays, setRideDays] = useState<RideDay[]>([]);
  const [care, setCare] = useState<CareEvent[]>([]);

  const loadAll = useCallback(async () => {
    const [r, g, d, c] = await Promise.all([
      supabase.from('resorts').select('id, name, region').order('name'),
      supabase.from('gear').select('*').order('created_at'),
      supabase.from('ride_days').select(RIDE_DAY_SELECT).order('date'),
      supabase.from('care_events').select('id, gear_id, kind, done_at'),
    ]);
    fail(r.error);
    fail(g.error);
    fail(d.error);
    fail(c.error);
    setResorts(r.data as Resort[]);
    setGear((g.data as GearRow[]).map(fromGear));
    setRideDays((d.data as RideDayRow[]).map(fromRideDay));
    setCare((c.data as CareRow[]).map(fromCare));
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setStatus('loading');
        const { data } = await supabase.auth.getSession();
        if (!data.session) {
          const { error: signInError } = await supabase.auth.signInAnonymously();
          fail(signInError);
        }
        await loadAll();
        if (!cancelled) setStatus('ready');
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : String(e));
          setStatus('error');
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [loadAll, attempt]);

  const addGear = useCallback(async (g: Omit<Gear, 'id'>) => {
    const { data, error: e } = await supabase.from('gear').insert(toGear(g)).select().single();
    fail(e);
    const created = fromGear(data as GearRow);
    setGear((prev) => [...prev, created]);
    return created;
  }, []);

  const addRideDay = useCallback(async (r: Omit<RideDay, 'id' | 'source'>) => {
    const { data, error: e } = await supabase
      .from('ride_days')
      .insert({ date: r.date, resort_id: r.resortId || null, conditions: r.conditions ?? null })
      .select('id')
      .single();
    fail(e);
    const dayId = (data as { id: string }).id;
    const { error: linkError } = await supabase
      .from('ride_day_gear')
      .insert(r.gearIds.map((gear_id) => ({ ride_day_id: dayId, gear_id })));
    if (linkError) {
      // Don't leave a day with no gear behind.
      await supabase.from('ride_days').delete().eq('id', dayId);
      fail(linkError);
    }
    setRideDays((prev) => [...prev, { ...r, id: dayId, source: 'manual' }]);
  }, []);

  const markCare = useCallback(async (gearId: string, kind: CareKind) => {
    const { data, error: e } = await supabase
      .from('care_events')
      .insert({ gear_id: gearId, kind, done_at: todayISO() })
      .select('id, gear_id, kind, done_at')
      .single();
    fail(e);
    setCare((prev) => [...prev, fromCare(data as CareRow)]);
  }, []);

  /** Fills an empty account with the demo quiver so the app has something to show. */
  const loadSample = useCallback(async () => {
    const { data: gearRows, error: e1 } = await supabase
      .from('gear')
      .insert(mockGear.map(({ id: _id, ...g }) => toGear(g)))
      .select('id');
    fail(e1);
    const idMap = new Map(mockGear.map((g, i) => [g.id, (gearRows as { id: string }[])[i].id]));

    const { data: dayRows, error: e2 } = await supabase
      .from('ride_days')
      .insert(mockRideDays.map((d) => ({ date: d.date, resort_id: d.resortId, conditions: d.conditions ?? null })))
      .select('id');
    fail(e2);
    const links = mockRideDays.flatMap((d, i) =>
      d.gearIds.map((gid) => ({ ride_day_id: (dayRows as { id: string }[])[i].id, gear_id: idMap.get(gid)! })),
    );
    const { error: e3 } = await supabase.from('ride_day_gear').insert(links);
    fail(e3);

    const { error: e4 } = await supabase
      .from('care_events')
      .insert(mockCare.map((c) => ({ gear_id: idMap.get(c.gearId)!, kind: c.kind, done_at: c.doneAt })));
    fail(e4);

    await loadAll();
  }, [loadAll]);

  const value = useMemo<Store>(
    () => ({
      status,
      error,
      resorts,
      gear,
      rideDays,
      care,
      addGear,
      addRideDay,
      markCare,
      loadSample,
      retry: () => setAttempt((n) => n + 1),
    }),
    [status, error, resorts, gear, rideDays, care, addGear, addRideDay, markCare, loadSample],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
