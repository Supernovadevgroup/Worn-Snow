import * as ImagePicker from 'expo-image-picker';
import { Camera } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button, Field, InkButton, Label, Toggle } from '@/components/ui';
import type { GearInput, PhotoPick } from '@/data/store';
import type { Gear, GearType } from '@/data/types';
import { DEFAULT_LIFESPAN, GEAR_LABEL, GEAR_TYPES, isValidISODate } from '@/lib/gear';
import { colors, gutter, radius, type, column } from '@/lib/theme';

const SIZE_HINT: Record<GearType, { label: string; placeholder: string }> = {
  board: { label: 'Length (cm)', placeholder: '157W' },
  bindings: { label: 'Size', placeholder: 'M' },
  boots: { label: 'Size (US)', placeholder: '10.5' },
  helmet: { label: 'Size', placeholder: 'L' },
  goggles: { label: 'Size', placeholder: 'M' },
  outerwear: { label: 'Size', placeholder: 'L' },
};

const MODEL_HINT: Record<GearType, [string, string]> = {
  board: ['Burton', 'Custom'],
  bindings: ['Union', 'Force'],
  boots: ['ThirtyTwo', 'Lashed Double BOA'],
  helmet: ['Giro', 'Ledge MIPS'],
  goggles: ['Smith', 'I/O MAG'],
  outerwear: ['Volcom', 'L Gore-Tex Jacket'],
};

type Props = {
  initial?: Gear;
  /** Values picked from the catalog, for a new piece of gear. */
  prefill?: Partial<GearInput>;
  initialType?: GearType;
  /** Shown above the form, e.g. which catalog product was picked. */
  header?: ReactNode;
  submitLabel: string;
  onSubmit: (g: GearInput, photo?: PhotoPick) => Promise<void>;
};

export function GearForm({ initial, prefill, initialType, header, submitLabel, onSubmit }: Props) {
  const base: Partial<GearInput> | undefined = initial ?? prefill;
  const [kind, setKind] = useState<GearType>(base?.type ?? initialType ?? 'board');
  const [brand, setBrand] = useState(base?.brand ?? '');
  const [model, setModel] = useState(base?.model ?? '');
  const [size, setSize] = useState(base?.size ?? '');
  const [year, setYear] = useState(base?.modelYear ? String(base.modelYear) : '');
  const [waist, setWaist] = useState(base?.waist ?? '');
  const [flex, setFlex] = useState(base?.flex ? String(base.flex) : '');
  const [profile, setProfile] = useState(base?.profile ?? '');
  const [price, setPrice] = useState(initial?.price != null ? String(initial.price) : '');
  const [purchased, setPurchased] = useState(initial?.purchasedAt ?? '');
  const [priorDays, setPriorDays] = useState(initial ? String(initial.priorDays) : '');
  const [photo, setPhoto] = useState<PhotoPick | undefined>();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const clear = (key: string) => errors[key] && setErrors(({ [key]: _omit, ...rest }) => rest);

  const pickPhoto = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.7,
    });
    if (!result.canceled && result.assets[0]) {
      setPhoto({ uri: result.assets[0].uri, mimeType: result.assets[0].mimeType ?? undefined });
    }
  };

  const submit = async () => {
    if (saving) return;
    const e: Record<string, string> = {};
    if (!brand.trim()) e.brand = 'Enter the brand.';
    if (!model.trim()) e.model = 'Enter the model.';
    const y = year ? Number(year) : undefined;
    if (year && !(Number.isInteger(y) && y! >= 1980 && y! <= 2100)) e.year = 'Enter a year like 2025.';
    const f = flex ? Number(flex) : undefined;
    if (flex && !(Number.isInteger(f) && f! >= 1 && f! <= 10)) e.flex = 'Flex is a whole number from 1 to 10.';
    const p = price ? Number(price.replace(/[$,]/g, '')) : undefined;
    if (price && !(p! >= 0)) e.price = 'Enter a price like 549.95.';
    if (purchased && !isValidISODate(purchased)) e.purchased = 'Use YYYY-MM-DD, like 2025-11-10.';
    const d = priorDays ? Number(priorDays) : 0;
    if (priorDays && !(Number.isInteger(d) && d >= 0)) e.priorDays = 'Enter a whole number of days.';
    setErrors(e);
    if (Object.keys(e).length) return;

    setSaving(true);
    try {
      await onSubmit(
        {
          type: kind,
          brand: brand.trim(),
          model: model.trim(),
          size,
          modelYear: y,
          waist: kind === 'board' ? waist : undefined,
          flex: f,
          profile: kind === 'board' ? profile : undefined,
          price: p,
          purchasedAt: purchased || undefined,
          priorDays: d,
          estLifespanDays: initial && initial.type === kind ? initial.estLifespanDays : DEFAULT_LIFESPAN[kind],
          retiredAt: initial?.retiredAt,
          notes: initial?.notes,
          catalogProductId: base?.catalogProductId,
        },
        photo,
      );
    } catch {
      setErrors({ form: "Couldn't save this gear. Check your connection and try again." });
      setSaving(false);
    }
  };

  const preview = photo?.uri ?? initial?.photoUrl;
  const [brandHint, modelHint] = MODEL_HINT[kind];

  return (
    <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
      {header}
      <Label>Category</Label>
      <View style={styles.wrap}>
        {GEAR_TYPES.map((t) => (
          <Toggle key={t} label={GEAR_LABEL[t]} on={kind === t} onPress={() => setKind(t)} />
        ))}
      </View>

      <View style={{ gap: 8 }}>
        <Label>Photo (optional)</Label>
        {preview && <Image source={{ uri: preview }} style={styles.photo} resizeMode="cover" />}
        <Button
          label={preview ? 'Change photo' : 'Add a photo'}
          icon={Camera}
          onPress={pickPhoto}
          style={{ alignSelf: 'flex-start' }}
        />
      </View>

      <Field label="Brand" value={brand} placeholder={brandHint} error={errors.brand}
        onChangeText={(v) => { setBrand(v); clear('brand'); }} autoCapitalize="words" />
      <Field label="Model" value={model} placeholder={modelHint} error={errors.model}
        onChangeText={(v) => { setModel(v); clear('model'); }} autoCapitalize="words" />

      <View style={styles.pair}>
        <View style={{ flex: 1 }}>
          <Field label={SIZE_HINT[kind].label} value={size} placeholder={SIZE_HINT[kind].placeholder} onChangeText={setSize} />
        </View>
        <View style={{ flex: 1 }}>
          <Field label="Year" value={year} placeholder="2025" keyboardType="number-pad" error={errors.year}
            onChangeText={(v) => { setYear(v); clear('year'); }} />
        </View>
      </View>

      {kind === 'board' && (
        <>
          <View style={styles.pair}>
            <View style={{ flex: 1 }}>
              <Field label="Waist" value={waist} placeholder="262 mm" onChangeText={setWaist} />
            </View>
            <View style={{ flex: 1 }}>
              <Field label="Flex (1–10)" value={flex} placeholder="6" keyboardType="number-pad" error={errors.flex}
                onChangeText={(v) => { setFlex(v); clear('flex'); }} />
            </View>
          </View>
          <Field label="Profile" value={profile} placeholder="Camber, hybrid rocker, flat" onChangeText={setProfile} />
        </>
      )}
      {(kind === 'bindings' || kind === 'boots') && (
        <Field label="Flex (1–10)" value={flex} placeholder="6" keyboardType="number-pad" error={errors.flex}
          onChangeText={(v) => { setFlex(v); clear('flex'); }} />
      )}

      <View style={styles.pair}>
        <View style={{ flex: 1 }}>
          <Field label="Price paid ($)" value={price} placeholder="549.95" keyboardType="decimal-pad" error={errors.price}
            onChangeText={(v) => { setPrice(v); clear('price'); }} />
        </View>
        <View style={{ flex: 1 }}>
          <Field label="Purchased" value={purchased} placeholder="2025-11-10" error={errors.purchased}
            onChangeText={(v) => { setPurchased(v); clear('purchased'); }} />
        </View>
      </View>

      <Field
        label="Days ridden before adding it"
        value={priorDays}
        placeholder="0"
        keyboardType="number-pad"
        error={errors.priorDays}
        hint="A rough count is fine. It's added to the days you log here."
        onChangeText={(v) => { setPriorDays(v); clear('priorDays'); }}
      />

      {errors.form && <Text style={type.body}>{errors.form}</Text>}
      <InkButton label={saving ? 'Saving…' : submitLabel} busy={saving} onPress={submit} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { ...column, padding: gutter, paddingBottom: 48, gap: 20 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: -12 },
  pair: { flexDirection: 'row', gap: 12 },
  photo: { width: '100%', aspectRatio: 4 / 3, borderRadius: radius, backgroundColor: colors.rule },
});
