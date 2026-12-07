import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AppState, Platform } from 'react-native';

import { mockCare, mockGear, mockRideDays } from './mock';
import type { CatalogProduct, CareEvent, CareKind, Conditions, Gear, GearType, Resort, RideDay } from './types';
import { todayISO } from '@/lib/gear';
import { supabase } from '@/lib/supabase';

type Status = 'loading' | 'ready' | 'error';

export type NewRideDay = Omit<RideDay, 'id' | 'source' | 'pending'>;
export type GearInput = Omit<Gear, 'id' | 'photoUrl' | 'photoPath'>;
export type PhotoPick = { uri: string; mimeType?: string };

type Store = {
  status: Status;
  error: string | null;
  /** True when the last load or save couldn't reach the server. */
  offline: boolean;
  pendingCount: number;
  resorts: Resort[];
  gear: Gear[];
  rideDays: RideDay[];
  care: CareEvent[];
  addGear: (g: GearInput, photo?: PhotoPick) => Promise<Gear>;
  updateGear: (id: string, patch: Partial<GearInput>, photo?: PhotoPick) => Promise<void>;
  setRetired: (id: string, retired: boolean) => Promise<void>;
  /** Returns 'synced' or 'saved-offline'. */
  addRideDay: (r: NewRideDay) => Promise<'synced' | 'saved-offline'>;
  markCare: (gearId: string, kind: CareKind) => Promise<void>;
  loadSample: () => Promise<void>;
  /** Search the gear catalog by brand/model words, optionally within one category. */
  searchCatalog: (query: string, type?: GearType) => Promise<CatalogProduct[]>;
  retry: () => void;
};

const StoreContext = createContext<Store | null>(null);

const OUTBOX_KEY = 'worn:outbox:rideDays:v1';
const SNAPSHOT_KEY = 'worn:snapshot:v1';
const PHOTO_BUCKET = 'gear-photos';

// ---- Row mapping (snake_case DB ↔ camelCase app) ----

type GearRow = {
  id: string;
  type: GearType;
  brand: string;
  model: string;
  size: string | null;
  model_year: number | null;
  waist: string | null;
  flex: number | null;
  profile: string | null;
  price: number | string | null;
  purchased_at: string | null;
  prior_days: number;
  est_lifespan_days: number;
  retired_at: string | null;
  notes: string | null;
  photo_path: string | null;
  catalog_product_id: string | null;
};

type CatalogRow = {
  id: string;
  source: CatalogProduct['source'];
  type: GearType;
  brand: string;
  model: string;
  model_year: number | null;
  sizes: string[];
  size_specs: Record<string, { waist?: string }> | null;
  flex: number | null;
  profile: string | null;
  shape: string | null;
  terrain: string | null;
  image_url: string | null;
};

const fromCatalog = (r: CatalogRow): CatalogProduct => ({
  id: r.id,
  source: r.source,
  type: r.type,
  brand: r.brand,
  model: r.model,
  modelYear: r.model_year ?? undefined,
  sizes: r.sizes ?? [],
  sizeSpecs: r.size_specs ?? {},
  flex: r.flex ?? undefined,
  profile: r.profile ?? undefined,
  shape: r.shape ?? undefined,
  terrain: r.terrain ?? undefined,
  imageUrl: r.image_url ?? undefined,
});

const CATALOG_SELECT = 'id, source, type, brand, model, model_year, sizes, size_specs, flex, profile, shape, terrain, image_url';

type RideDayRow = {
  id: string;
  date: string;
  resort_id: string | null;
  conditions: Conditions | null;
  notes: string | null;
  source: RideDay['source'];
  ride_day_gear: { gear_id: string }[];
};

type CareRow = { id: string; gear_id: string; kind: CareKind; done_at: string };

type OutboxItem = NewRideDay & { tempId: string };

const fromGear = (r: GearRow): Gear => ({
  id: r.id,
  type: r.type,
  brand: r.brand,
  model: r.model,
  size: r.size ?? undefined,
  modelYear: r.model_year ?? undefined,
  waist: r.waist ?? undefined,
  flex: r.flex ?? undefined,
  profile: r.profile ?? undefined,
  price: r.price == null ? undefined : Number(r.price),
  purchasedAt: r.purchased_at ?? undefined,
  priorDays: r.prior_days,
  estLifespanDays: r.est_lifespan_days,
  retiredAt: r.retired_at ?? undefined,
  notes: r.notes ?? undefined,
  photoPath: r.photo_path ?? undefined,
  catalogProductId: r.catalog_product_id ?? undefined,
});

const blank = (v: string | undefined) => (v && v.trim() ? v.trim() : null);

function toGearPatch(g: Partial<GearInput>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if ('type' in g) out.type = g.type;
  if ('brand' in g) out.brand = g.brand;
  if ('model' in g) out.model = g.model;
  if ('size' in g) out.size = blank(g.size);
  if ('modelYear' in g) out.model_year = g.modelYear ?? null;
  if ('waist' in g) out.waist = blank(g.waist);
  if ('flex' in g) out.flex = g.flex ?? null;
  if ('profile' in g) out.profile = blank(g.profile);
  if ('price' in g) out.price = g.price ?? null;
  if ('purchasedAt' in g) out.purchased_at = g.purchasedAt ?? null;
  if ('priorDays' in g) out.prior_days = g.priorDays;
  if ('estLifespanDays' in g) out.est_lifespan_days = g.estLifespanDays;
  if ('retiredAt' in g) out.retired_at = g.retiredAt ?? null;
  if ('notes' in g) out.notes = blank(g.notes);
  if ('catalogProductId' in g) out.catalog_product_id = g.catalogProductId ?? null;
  return out;
}

const fromRideDay = (r: RideDayRow): RideDay => ({
  id: r.id,
  date: r.date,
  resortId: r.resort_id ?? '',
  conditions: r.conditions ?? undefined,
  notes: r.notes ?? undefined,
  source: r.source,
  gearIds: r.ride_day_gear.map((x) => x.gear_id),
});

const fromCare = (r: CareRow): CareEvent => ({ id: r.id, gearId: r.gear_id, kind: r.kind, doneAt: r.done_at });

const outboxToRideDay = (o: OutboxItem): RideDay => ({
  id: o.tempId,
  date: o.date,
  resortId: o.resortId,
  conditions: o.conditions,
  notes: o.notes,
  gearIds: o.gearIds,
  source: 'manual',
  pending: true,
});

const RIDE_DAY_SELECT = 'id, date, resort_id, conditions, notes, source, ride_day_gear(gear_id)';

function fail(error: { message: string } | null): asserts error is null {
  if (error) throw new Error(error.message);
}

export function isNetworkError(e: unknown): boolean {
  const msg = e instanceof Error ? e.message : String(e);
  return /failed to fetch|network request failed|networkerror|load failed|fetch failed|network error/i.test(msg);
}

async function readOutbox(): Promise<OutboxItem[]> {
  try {
    return JSON.parse((await AsyncStorage.getItem(OUTBOX_KEY)) ?? '[]') as OutboxItem[];
  } catch {
    return [];
  }
}

const writeOutbox = (items: OutboxItem[]) => AsyncStorage.setItem(OUTBOX_KEY, JSON.stringify(items));

async function insertRideDay(r: NewRideDay): Promise<string> {
  const { data, error } = await supabase
    .from('ride_days')
    .insert({ date: r.date, resort_id: r.resortId || null, conditions: r.conditions ?? null, notes: blank(r.notes) })
    .select('id')
    .single();
  fail(error);
  const dayId = (data as { id: string }).id;
  const { error: linkError } = await supabase
    .from('ride_day_gear')
    .insert(r.gearIds.map((gear_id) => ({ ride_day_id: dayId, gear_id })));
  if (linkError) {
    await supabase.from('ride_days').delete().eq('id', dayId);
    fail(linkError);
  }
  return dayId;
}

async function uploadPhoto(gearId: string, photo: PhotoPick): Promise<string> {
  const { data: userData } = await supabase.auth.getUser();
  const userId = userData.user?.id;
  if (!userId) throw new Error('Not signed in');
  const contentType = photo.mimeType ?? 'image/jpeg';
  const ext = contentType.split('/')[1]?.replace('jpeg', 'jpg') ?? 'jpg';
  const path = `${userId}/${gearId}-${Date.now()}.${ext}`;
  const body = await fetch(photo.uri).then((res) => res.arrayBuffer());
  const { error } = await supabase.storage.from(PHOTO_BUCKET).upload(path, body, { contentType, upsert: true });
  fail(error);
  return path;
}

async function withPhotoUrls(gear: Gear[]): Promise<Gear[]> {
  const paths = gear.map((g) => g.photoPath).filter((p): p is string => Boolean(p));
  if (paths.length === 0) return gear;
  const { data } = await supabase.storage.from(PHOTO_BUCKET).createSignedUrls(paths, 60 * 60 * 24);
  const urls = new Map((data ?? []).map((d) => [d.path, d.signedUrl]));
  return gear.map((g) => (g.photoPath ? { ...g, photoUrl: urls.get(g.photoPath) ?? undefined } : g));
}

// ---- Provider ----

export function StoreProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>('loading');
  const [error, setError] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [resorts, setResorts] = useState<Resort[]>([]);
  const [gear, setGear] = useState<Gear[]>([]);
  const [syncedDays, setSyncedDays] = useState<RideDay[]>([]);
  const [outbox, setOutbox] = useState<OutboxItem[]>([]);
  const [care, setCare] = useState<CareEvent[]>([]);
  const flushing = useRef(false);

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
    const snapshot = {
      resorts: r.data as Resort[],
      gear: await withPhotoUrls((g.data as GearRow[]).map(fromGear)),
      rideDays: (d.data as RideDayRow[]).map(fromRideDay),
      care: (c.data as CareRow[]).map(fromCare),
    };
    setResorts(snapshot.resorts);
    setGear(snapshot.gear);
    setSyncedDays(snapshot.rideDays);
    setCare(snapshot.care);
    setOffline(false);
    AsyncStorage.setItem(SNAPSHOT_KEY, JSON.stringify(snapshot)).catch(() => {});
  }, []);

  /** Push days saved offline. Leaves anything that still can't sync in the outbox. */
  const flush = useCallback(async () => {
    if (flushing.current) return;
    flushing.current = true;
    try {
      let items = await readOutbox();
      if (items.length === 0) return;
      for (const item of [...items]) {
        try {
          const id = await insertRideDay(item);
          items = items.filter((x) => x.tempId !== item.tempId);
          await writeOutbox(items);
          setOutbox(items);
          setSyncedDays((prev) => [...prev, { ...outboxToRideDay(item), id, pending: false }]);
          setOffline(false);
        } catch (e) {
          if (isNetworkError(e)) {
            setOffline(true);
            break;
          }
          // A real error (e.g. gear deleted): drop it rather than retry forever.
          items = items.filter((x) => x.tempId !== item.tempId);
          await writeOutbox(items);
          setOutbox(items);
        }
      }
    } finally {
      flushing.current = false;
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setStatus('loading');
      setOutbox(await readOutbox());
      try {
        const { data } = await supabase.auth.getSession();
        if (!data.session) {
          const { error: signInError } = await supabase.auth.signInAnonymously();
          fail(signInError);
        }
        await loadAll();
        await flush();
        if (!cancelled) setStatus('ready');
      } catch (e) {
        if (cancelled) return;
        // Bad signal on the mountain: fall back to the last copy saved on this phone.
        const cached = isNetworkError(e) ? await AsyncStorage.getItem(SNAPSHOT_KEY) : null;
        if (cached) {
          const s = JSON.parse(cached);
          setResorts(s.resorts);
          setGear(s.gear);
          setSyncedDays(s.rideDays);
          setCare(s.care);
          setOffline(true);
          setStatus('ready');
        } else {
          setError(isNetworkError(e) ? 'network' : e instanceof Error ? e.message : String(e));
          setStatus('error');
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [loadAll, flush, attempt]);

  // Retry the outbox when the app comes back to the foreground, the browser goes online, or every 30s.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => s === 'active' && flush());
    const timer = setInterval(() => flush(), 30_000);
    const onOnline = () => flush();
    if (Platform.OS === 'web' && typeof window !== 'undefined') window.addEventListener('online', onOnline);
    return () => {
      sub.remove();
      clearInterval(timer);
      if (Platform.OS === 'web' && typeof window !== 'undefined') window.removeEventListener('online', onOnline);
    };
  }, [flush]);

  const addGear = useCallback(async (g: GearInput, photo?: PhotoPick) => {
    const { data, error: e } = await supabase.from('gear').insert(toGearPatch(g)).select().single();
    fail(e);
    let created = fromGear(data as GearRow);
    if (photo) {
      const path = await uploadPhoto(created.id, photo);
      const { error: pe } = await supabase.from('gear').update({ photo_path: path }).eq('id', created.id);
      fail(pe);
      [created] = await withPhotoUrls([{ ...created, photoPath: path }]);
    }
    setGear((prev) => [...prev, created]);
    return created;
  }, []);

  const updateGear = useCallback(async (id: string, patch: Partial<GearInput>, photo?: PhotoPick) => {
    const row = toGearPatch(patch);
    if (photo) row.photo_path = await uploadPhoto(id, photo);
    const { data, error: e } = await supabase.from('gear').update(row).eq('id', id).select().single();
    fail(e);
    const [updated] = await withPhotoUrls([fromGear(data as GearRow)]);
    setGear((prev) => prev.map((g) => (g.id === id ? updated : g)));
  }, []);

  const setRetired = useCallback(
    (id: string, retired: boolean) => updateGear(id, { retiredAt: retired ? todayISO() : undefined }),
    [updateGear],
  );

  const addRideDay = useCallback(async (r: NewRideDay) => {
    try {
      const id = await insertRideDay(r);
      setSyncedDays((prev) => [...prev, { ...r, id, source: 'manual' }]);
      return 'synced' as const;
    } catch (e) {
      if (!isNetworkError(e)) throw e;
      const item: OutboxItem = { ...r, tempId: `local-${Date.now()}` };
      const items = [...(await readOutbox()), item];
      await writeOutbox(items);
      setOutbox(items);
      setOffline(true);
      return 'saved-offline' as const;
    }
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

  const loadSample = useCallback(async () => {
    const { data: gearRows, error: e1 } = await supabase
      .from('gear')
      .insert(mockGear.map(({ id: _id, ...g }) => toGearPatch(g)))
      .select('id');
    fail(e1);
    const idMap = new Map(mockGear.map((g, i) => [g.id, (gearRows as { id: string }[])[i].id]));

    const { data: dayRows, error: e2 } = await supabase
      .from('ride_days')
      .insert(
        mockRideDays.map((d) => ({ date: d.date, resort_id: d.resortId, conditions: d.conditions ?? null, notes: d.notes ?? null })),
      )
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

  const searchCatalog = useCallback(async (query: string, type?: GearType) => {
    let q = supabase.from('catalog_products').select(CATALOG_SELECT);
    if (type) q = q.eq('type', type);
    // Every word must match the brand or the model. Strip characters PostgREST filters treat specially.
    const words = query
      .toLowerCase()
      .replace(/[^a-z0-9.\-/ ]/g, ' ')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 4);
    for (const w of words) q = q.or(`brand.ilike.%${w}%,model.ilike.%${w}%`);
    const { data, error: e } = await q.order('brand').order('model').limit(40);
    fail(e);
    return (data as CatalogRow[]).map(fromCatalog);
  }, []);

  const rideDays = useMemo(() => [...syncedDays, ...outbox.map(outboxToRideDay)], [syncedDays, outbox]);

  const value = useMemo<Store>(
    () => ({
      status,
      error,
      offline,
      pendingCount: outbox.length,
      resorts,
      gear,
      rideDays,
      care,
      addGear,
      updateGear,
      setRetired,
      addRideDay,
      markCare,
      loadSample,
      searchCatalog,
      retry: () => setAttempt((n) => n + 1),
    }),
    [status, error, offline, outbox.length, resorts, gear, rideDays, care, addGear, updateGear, setRetired, addRideDay, markCare, loadSample, searchCatalog],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
