import { router, useLocalSearchParams } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { GearForm } from '@/components/GearForm';
import { Field, Icon, Label, Rule, Skeleton, TextLink, Toggle } from '@/components/ui';
import { useStore, type GearInput } from '@/data/store';
import type { CatalogProduct, GearType } from '@/data/types';
import { DEFAULT_LIFESPAN, GEAR_LABEL, GEAR_TYPES } from '@/lib/gear';
import { colors, gutter, touch, type, column } from '@/lib/theme';

const SEARCH_HINT: Record<GearType, string> = {
  board: 'Burton Custom, Jones Mountain Twin…',
  bindings: 'Union Force, Burton Cartel…',
  boots: 'ThirtyTwo Lashed, Burton Photon…',
  helmet: 'Giro Ledge, Smith Mission…',
  goggles: 'Smith I/O MAG, Oakley Flight Deck…',
  outerwear: 'Volcom, Burton [ak], 686…',
};

const PLURAL: Record<GearType, string> = {
  board: 'boards',
  bindings: 'bindings',
  boots: 'boots',
  helmet: 'helmets',
  goggles: 'goggles',
  outerwear: 'outerwear',
};

type Step = { name: 'search' } | { name: 'size'; product: CatalogProduct } | { name: 'form'; prefill?: Partial<GearInput>; product?: CatalogProduct };

export default function AddGearScreen() {
  const { type: t } = useLocalSearchParams<{ type?: string }>();
  const { addGear } = useStore();
  const [kind, setKind] = useState<GearType>(GEAR_TYPES.includes(t as GearType) ? (t as GearType) : 'board');
  const [step, setStep] = useState<Step>({ name: 'search' });

  const save = async (g: GearInput, photo?: Parameters<typeof addGear>[1]) => {
    const created = await addGear(g, photo);
    router.replace(`/gear/${created.id}`);
  };

  const pick = (product: CatalogProduct) => {
    if (product.sizes.length > 1) setStep({ name: 'size', product });
    else choose(product, product.sizes[0]);
  };

  const choose = (product: CatalogProduct, size?: string) =>
    setStep({
      name: 'form',
      product,
      prefill: {
        type: product.type,
        brand: product.brand,
        model: product.model,
        size,
        modelYear: product.modelYear,
        waist: size ? product.sizeSpecs[size]?.waist : undefined,
        flex: product.flex,
        profile: product.profile,
        estLifespanDays: DEFAULT_LIFESPAN[product.type],
        catalogProductId: product.id,
      },
    });

  if (step.name === 'form') {
    return (
      <GearForm
        key={step.product?.id ?? 'manual'}
        prefill={step.prefill}
        initialType={kind}
        submitLabel="Add gear"
        onSubmit={save}
        header={
          <View style={{ gap: 2 }}>
            <Label>{step.product ? 'From the catalog' : 'Entering it yourself'}</Label>
            {step.product && (
              <Text style={type.bodyStrong}>
                {step.product.brand} {step.product.model}
                {step.product.modelYear ? <Text style={type.monoSmall}>  {step.product.modelYear}</Text> : null}
              </Text>
            )}
            <TextLink label="Search the catalog again" onPress={() => setStep({ name: 'search' })} />
          </View>
        }
      />
    );
  }

  if (step.name === 'size') {
    const p = step.product;
    return (
      <ScrollView contentContainerStyle={styles.page}>
        <Label>{GEAR_LABEL[p.type]}</Label>
        <Text style={type.h2}>
          {p.brand} {p.model}
        </Text>
        <Text style={type.monoSmall}>{specLine(p)}</Text>

        <Label style={{ marginTop: 28 }}>Your size</Label>
        <View style={styles.wrap}>
          {p.sizes.map((s) => (
            <Toggle key={s} label={s} on={false} onPress={() => choose(p, s)} />
          ))}
        </View>
        <TextLink label="Not sure, skip size" onPress={() => choose(p)} />
        <TextLink label="Back to search" color={colors.muted} onPress={() => setStep({ name: 'search' })} />
      </ScrollView>
    );
  }

  return <CatalogSearch kind={kind} setKind={setKind} onPick={pick} onManual={() => setStep({ name: 'form' })} />;
}

function CatalogSearch({
  kind,
  setKind,
  onPick,
  onManual,
}: {
  kind: GearType;
  setKind: (k: GearType) => void;
  onPick: (p: CatalogProduct) => void;
  onManual: () => void;
}) {
  const { searchCatalog } = useStore();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<CatalogProduct[] | null>(null);
  const [error, setError] = useState(false);
  const seq = useRef(0);

  useEffect(() => {
    const id = ++seq.current;
    const timer = setTimeout(async () => {
      try {
        const rows = await searchCatalog(query, kind);
        if (id === seq.current) {
          setError(false);
          setResults(rows);
        }
      } catch {
        if (id === seq.current) {
          setResults([]);
          setError(true);
        }
      }
    }, query ? 250 : 0);
    return () => clearTimeout(timer);
  }, [query, kind, searchCatalog]);

  const isSample = results?.some((r) => r.source === 'sample');

  return (
    <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
      <Label>Category</Label>
      <View style={styles.wrap}>
        {GEAR_TYPES.map((g) => (
          <Toggle
            key={g}
            label={GEAR_LABEL[g]}
            on={kind === g}
            onPress={() => {
              setKind(g);
              setResults(null);
            }}
          />
        ))}
      </View>

      <View style={{ marginTop: 20 }}>
        <Field
          label={`Search ${PLURAL[kind]}`}
          value={query}
          onChangeText={setQuery}
          placeholder={SEARCH_HINT[kind]}
          autoCorrect={false}
          autoCapitalize="none"
          returnKeyType="search"
        />
      </View>

      <Rule style={{ marginTop: 20 }} />

      {results === null ? (
        [0, 1, 2, 3].map((i) => (
          <View key={i} style={[styles.row, { gap: 8 }]}>
            <View style={{ flex: 1, gap: 6 }}>
              <Skeleton width="55%" />
              <Skeleton width="35%" height={12} />
            </View>
          </View>
        ))
      ) : error ? (
        <View style={{ paddingVertical: 16 }}>
          <Text style={type.body}>Couldn’t search the catalog. Check your connection and try again.</Text>
        </View>
      ) : results.length === 0 ? (
        <View style={{ paddingVertical: 16, gap: 4 }}>
          <Text style={type.body}>
            No {PLURAL[kind]} match “{query}”.
          </Text>
          <Text style={type.small}>Check the spelling, or search just the brand.</Text>
        </View>
      ) : (
        results.map((p) => (
          <Pressable
            key={p.id}
            accessibilityRole="button"
            onPress={() => onPick(p)}
            style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}
          >
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={type.bodyStrong}>
                {p.brand} {p.model}
              </Text>
              <Text style={type.monoSmall}>{specLine(p)}</Text>
            </View>
            <Icon icon={ChevronRight} size={20} color={colors.muted} />
          </Pressable>
        ))
      )}

      <View style={{ marginTop: 16 }}>
        <TextLink label="Not listed? Enter it yourself" onPress={onManual} />
        {isSample && (
          <Text style={[type.small, { marginTop: 4 }]}>
            This is a sample catalog. Evo’s full catalog is coming.
          </Text>
        )}
      </View>
    </ScrollView>
  );
}

function specLine(p: CatalogProduct): string {
  return [
    p.modelYear,
    p.flex ? `flex ${p.flex}/10` : undefined,
    p.profile,
    p.terrain,
  ]
    .filter(Boolean)
    .join(' · ');
}

const styles = StyleSheet.create({
  page: { ...column, padding: gutter, paddingBottom: 48 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: touch + 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.rule,
  },
});
