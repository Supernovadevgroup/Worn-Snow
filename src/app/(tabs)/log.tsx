import { router } from 'expo-router';
import { Check, ChevronLeft, ChevronRight, CirclePlus, WifiOff } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Field, Icon, InkButton, Label, Notice, PrimaryButton, Rule, TextLink, Thumb, Toggle } from '@/components/ui';
import { useStore } from '@/data/store';
import type { Conditions } from '@/data/types';
import { CATEGORIES, formatDate, GEAR_LABEL, gearName, lastSetupIds, plural, shiftDate, todayISO } from '@/lib/gear';
import { colors, gutter, touch, type, column } from '@/lib/theme';

const CONDITIONS: Conditions[] = ['powder', 'groomers', 'ice', 'slush', 'park'];

export default function LogDayScreen() {
  const { gear, rideDays, resorts, addRideDay } = useStore();
  const insets = useSafeAreaInsets();
  const active = gear.filter((g) => !g.retiredAt);
  const today = todayISO();
  const lastDay = [...rideDays].sort((a, b) => b.date.localeCompare(a.date))[0];
  const defaultSetup = lastSetupIds(gear, rideDays);
  const defaultResort = lastDay?.resortId || resorts[0]?.id || '';

  const [date, setDate] = useState(today);
  const [resortId, setResortId] = useState<string | null>(null);
  const [picked, setPicked] = useState<string[] | null>(null);
  const [changingSetup, setChangingSetup] = useState(false);
  const [conditions, setConditions] = useState<Conditions | undefined>();
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<'quick' | 'full' | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const resort = resortId ?? defaultResort;
  const gearIds = picked ?? defaultSetup;
  const resortName = (id: string) => resorts.find((r) => r.id === id)?.name ?? 'your last resort';
  const loggedToday = rideDays.some((r) => r.date === today);

  if (active.length === 0) {
    return (
      <View style={[styles.page, { paddingTop: insets.top + 20 }]}>
        <Text style={type.title}>Log a day</Text>
        <Text style={[type.body, { marginTop: 24 }]}>Add a board first so there’s something to log.</Text>
        <TextLink label="Add your first board" onPress={() => router.push('/gear/new?type=board')} />
      </View>
    );
  }

  const save = async (kind: 'quick' | 'full') => {
    if (busy) return;
    const ids = (kind === 'quick' ? defaultSetup : gearIds).filter((id) => active.some((g) => g.id === id));
    if (ids.length === 0) {
      setError('Pick at least one piece of gear.');
      return;
    }
    setError(null);
    setBusy(kind);
    try {
      const day = kind === 'quick' ? today : date;
      const where = kind === 'quick' ? defaultResort : resort;
      const result = await addRideDay({
        date: day,
        resortId: where,
        gearIds: ids,
        conditions: kind === 'quick' ? undefined : conditions,
        notes: kind === 'quick' ? undefined : notes,
      });
      const when = day === today ? 'today' : formatDate(day);
      setDone(
        result === 'saved-offline'
          ? `Logged ${when} at ${resortName(where)}. Saved on this phone, will sync when you're back online.`
          : `Logged ${when} at ${resortName(where)}.`,
      );
      setConditions(undefined);
      setNotes('');
      setPicked(null);
      setChangingSetup(false);
      setDate(today);
    } catch {
      setError("Couldn't save this day. Check your connection and try again.");
    } finally {
      setBusy(null);
    }
  };

  const setupGear = active.filter((g) => gearIds.includes(g.id));

  return (
    <ScrollView contentContainerStyle={[styles.page, { paddingTop: insets.top + 20 }]} keyboardShouldPersistTaps="handled">
      <Text style={type.title}>Log a day</Text>

      {/* One-tap shortcut: the dominant element */}
      <View style={{ marginTop: 20, gap: 8 }}>
        <PrimaryButton
          label={busy === 'quick' ? 'Saving…' : 'Rode today with my current setup'}
          icon={CirclePlus}
          busy={busy === 'quick'}
          onPress={() => save('quick')}
        />
        <Text style={type.small}>
          {formatDate(today)} · {resortName(defaultResort)} ·{' '}
          {plural(active.filter((g) => defaultSetup.includes(g.id)).length, 'piece')} of gear
        </Text>
        {loggedToday && !done && <Text style={type.small}>You already logged a day today.</Text>}
      </View>

      {done && <Notice icon={done.includes('this phone') ? WifiOff : Check}>{done}</Notice>}
      {error && <Text style={[type.body, { marginTop: 4 }]}>{error}</Text>}

      <Rule style={{ marginVertical: 28 }} />
      <Label>Or log the details</Label>

      {/* Date */}
      <View style={styles.dateRow}>
        <Pressable accessibilityLabel="Previous day" onPress={() => setDate(shiftDate(date, -1))} style={styles.chev}>
          <Icon icon={ChevronLeft} size={24} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={type.mono}>{formatDate(date, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</Text>
          <Text style={type.small}>{date === today ? 'Today' : date === shiftDate(today, -1) ? 'Yesterday' : ' '}</Text>
        </View>
        <Pressable
          accessibilityLabel="Next day"
          onPress={() => date < today && setDate(shiftDate(date, 1))}
          style={styles.chev}
        >
          <Icon icon={ChevronRight} size={24} color={date < today ? colors.ink : colors.rule} />
        </Pressable>
      </View>

      {/* Resort */}
      <Label style={styles.fieldLabel}>Resort</Label>
      <View style={styles.wrap}>
        {resorts.map((r) => (
          <Toggle key={r.id} label={r.name} on={resort === r.id} onPress={() => setResortId(r.id)} />
        ))}
      </View>

      {/* Setup */}
      <View style={[styles.setupHead, styles.fieldLabel]}>
        <Label>Setup</Label>
        <TextLink label={changingSetup ? 'Done' : 'Change'} onPress={() => setChangingSetup((v) => !v)} />
      </View>
      {changingSetup ? (
        CATEGORIES.map((cat) => {
          const items = active.filter((g) => cat.types.includes(g.type));
          if (items.length === 0) return null;
          return (
            <View key={cat.label} style={{ marginBottom: 12, gap: 6 }}>
              <Text style={type.small}>{cat.label}</Text>
              <View style={styles.wrap}>
                {items.map((g) => (
                  <Toggle
                    key={g.id}
                    label={gearName(g)}
                    on={gearIds.includes(g.id)}
                    onPress={() => {
                      setError(null);
                      setPicked(gearIds.includes(g.id) ? gearIds.filter((x) => x !== g.id) : [...gearIds, g.id]);
                    }}
                  />
                ))}
              </View>
            </View>
          );
        })
      ) : (
        <View>
          {setupGear.length === 0 && <Text style={type.body}>Nothing picked.</Text>}
          {setupGear.map((g) => (
            <View key={g.id} style={styles.setupRow}>
              <Thumb gear={g} size={36} />
              <Text style={[type.bodyStrong, { flex: 1 }]} numberOfLines={1}>
                {gearName(g)}
              </Text>
              <Text style={type.label}>{GEAR_LABEL[g.type]}</Text>
            </View>
          ))}
        </View>
      )}

      {/* Conditions */}
      <Label style={styles.fieldLabel}>Conditions (optional)</Label>
      <View style={styles.wrap}>
        {CONDITIONS.map((c) => (
          <Toggle
            key={c}
            label={c[0].toUpperCase() + c.slice(1)}
            on={conditions === c}
            onPress={() => setConditions(conditions === c ? undefined : c)}
          />
        ))}
      </View>

      <View style={styles.fieldLabel}>
        <Field
          label="Notes (optional)"
          value={notes}
          onChangeText={setNotes}
          placeholder="Wind hold on the summit lift. Groomers firm by noon."
          multiline
        />
      </View>

      <View style={{ marginTop: 24 }}>
        <InkButton label={busy === 'full' ? 'Saving…' : 'Log this day'} busy={busy === 'full'} onPress={() => save('full')} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { ...column, padding: gutter, paddingBottom: 48 },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 },
  chev: { width: touch, height: touch, alignItems: 'center', justifyContent: 'center' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  fieldLabel: { marginTop: 24, marginBottom: 8 },
  setupHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  setupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 52,
    borderBottomWidth: 1,
    borderBottomColor: colors.rule,
  },
});
