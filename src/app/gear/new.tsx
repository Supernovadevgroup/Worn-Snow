import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Chip, PrimaryButton, SectionLabel } from '@/components/ui';
import { useStore } from '@/data/store';
import type { GearType } from '@/data/types';
import { DEFAULT_LIFESPAN, GEAR_LABEL, todayISO } from '@/lib/gear';
import { colors, radius } from '@/lib/theme';

const TYPES = Object.keys(GEAR_LABEL) as GearType[];

export default function AddGearScreen() {
  const { addGear } = useStore();
  const [type, setType] = useState<GearType>('board');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [size, setSize] = useState('');
  const [price, setPrice] = useState('');
  const [priorDays, setPriorDays] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (saving) return;
    const e: Record<string, string> = {};
    if (!brand.trim()) e.brand = 'Enter a brand';
    if (!model.trim()) e.model = 'Enter a model';
    if (price && !(Number(price) >= 0)) e.price = 'Enter a number';
    if (priorDays && !(Number.isInteger(Number(priorDays)) && Number(priorDays) >= 0)) e.priorDays = 'Enter a whole number';
    setErrors(e);
    if (Object.keys(e).length) return;

    setSaving(true);
    let created;
    try {
      created = await addGear({
      type,
      brand: brand.trim(),
      model: model.trim(),
      size: size.trim() || undefined,
      price: price ? Number(price) : undefined,
      purchasedAt: todayISO(),
      priorDays: priorDays ? Number(priorDays) : 0,
      estLifespanDays: DEFAULT_LIFESPAN[type],
      });
    } catch (err) {
      setErrors({ form: err instanceof Error ? err.message : "Couldn't save. Try again." });
      setSaving(false);
      return;
    }
    router.replace(`/gear/${created.id}`);
  };

  const clear = (key: string) => errors[key] && setErrors(({ [key]: _, ...rest }) => rest);

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <SectionLabel>Type</SectionLabel>
      <View style={styles.wrap}>
        {TYPES.map((t) => (
          <Chip key={t} label={GEAR_LABEL[t]} selected={type === t} onPress={() => setType(t)} />
        ))}
      </View>

      <Field label="Brand" value={brand} placeholder="Burton" error={errors.brand}
        onChangeText={(v) => { setBrand(v); clear('brand'); }} />
      <Field label="Model" value={model} placeholder="Custom" error={errors.model}
        onChangeText={(v) => { setModel(v); clear('model'); }} />
      <Field label="Size" value={size} placeholder="158" onChangeText={setSize} />
      <Field label="Price paid ($)" value={price} placeholder="549" keyboardType="decimal-pad" error={errors.price}
        onChangeText={(v) => { setPrice(v); clear('price'); }} />
      <Field label="Days already ridden" value={priorDays} placeholder="0" keyboardType="number-pad" error={errors.priorDays}
        onChangeText={(v) => { setPriorDays(v); clear('priorDays'); }} />

      <View style={{ marginTop: 12 }}>
        {errors.form && <Text style={styles.error}>{errors.form}</Text>}
        <PrimaryButton label={saving ? 'Saving…' : 'Add to quiver'} onPress={save} />
      </View>
    </ScrollView>
  );
}

function Field(props: {
  label: string;
  value: string;
  placeholder: string;
  onChangeText: (v: string) => void;
  keyboardType?: 'default' | 'decimal-pad' | 'number-pad';
  error?: string;
}) {
  return (
    <View style={{ gap: 6 }}>
      <SectionLabel>{props.label}</SectionLabel>
      <TextInput
        value={props.value}
        onChangeText={props.onChangeText}
        placeholder={props.placeholder}
        placeholderTextColor={colors.textMuted}
        keyboardType={props.keyboardType ?? 'default'}
        accessibilityLabel={props.label}
        style={[styles.input, props.error && { borderColor: colors.bad }]}
      />
      {props.error && <Text style={styles.error}>{props.error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 8 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  input: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 15,
    color: colors.text,
  },
  error: { color: colors.bad, fontSize: 13 },
});
