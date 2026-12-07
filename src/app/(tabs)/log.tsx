import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Chip, PrimaryButton, Row, SectionLabel, text } from '@/components/ui';
import { useStore } from '@/data/store';
import type { Conditions } from '@/data/types';
import { formatDate, gearName, shiftDate, todayISO } from '@/lib/gear';
import { colors } from '@/lib/theme';

const CONDITIONS: Conditions[] = ['powder', 'groomers', 'ice', 'park'];

export default function LogDayScreen() {
  const { gear, rideDays, resorts, addRideDay } = useStore();
  const [saving, setSaving] = useState(false);
  const active = gear.filter((g) => !g.retiredAt);
  const last = [...rideDays].sort((a, b) => b.date.localeCompare(a.date))[0];

  const [date, setDate] = useState(todayISO());
  const [resortId, setResortId] = useState(last?.resortId ?? resorts[0]?.id ?? '');
  // null = untouched: follow the last setup (or all active gear) as data loads.
  const [picked, setPicked] = useState<string[] | null>(null);
  const gearIds = picked ?? last?.gearIds ?? active.map((g) => g.id);
  const [conditions, setConditions] = useState<Conditions | undefined>();
  const [error, setError] = useState<string | null>(null);

  const today = todayISO();
  const toggleGear = (id: string) => {
    setError(null);
    setPicked(gearIds.includes(id) ? gearIds.filter((x) => x !== id) : [...gearIds, id]);
  };

  const save = async () => {
    if (saving) return;
    const ids = gearIds.filter((id) => active.some((g) => g.id === id));
    if (ids.length === 0) {
      setError('Pick at least one piece of gear');
      return;
    }
    setSaving(true);
    try {
      await addRideDay({ date, resortId, conditions, gearIds: ids });
      setConditions(undefined);
      setPicked(null);
      setDate(todayISO());
      router.navigate('/');
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't save. Try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <SectionLabel>Date</SectionLabel>
      <Row>
        <Pressable accessibilityLabel="Previous day" onPress={() => setDate(shiftDate(date, -1))} hitSlop={8}>
          <Ionicons name="chevron-back" size={20} color={colors.text} />
        </Pressable>
        <Text style={[text.title, { flex: 1, textAlign: 'center' }]}>
          {date === today ? 'Today · ' : ''}
          {formatDate(date)}
        </Text>
        <Pressable
          accessibilityLabel="Next day"
          onPress={() => date < today && setDate(shiftDate(date, 1))}
          hitSlop={8}
        >
          <Ionicons name="chevron-forward" size={20} color={date < today ? colors.text : colors.border} />
        </Pressable>
      </Row>

      <SectionLabel>Resort</SectionLabel>
      <View style={styles.wrap}>
        {resorts.map((r) => (
          <Chip key={r.id} label={r.name} selected={resortId === r.id} onPress={() => setResortId(r.id)} />
        ))}
      </View>

      <SectionLabel>Gear used</SectionLabel>
      <Text style={text.sub}>Starts with your last setup</Text>
      <View style={styles.wrap}>
        {active.map((g) => (
          <Chip key={g.id} label={gearName(g)} selected={gearIds.includes(g.id)} onPress={() => toggleGear(g.id)} />
        ))}
      </View>
      {error && <Text style={styles.error}>{error}</Text>}

      <SectionLabel>Conditions</SectionLabel>
      <View style={styles.wrap}>
        {CONDITIONS.map((c) => (
          <Chip
            key={c}
            label={c[0].toUpperCase() + c.slice(1)}
            selected={conditions === c}
            onPress={() => setConditions(conditions === c ? undefined : c)}
          />
        ))}
      </View>

      <Row style={{ borderStyle: 'dashed', marginTop: 8 }}>
        <Ionicons name="sync-outline" size={18} color={colors.textMuted} />
        <Text style={[text.sub, { flex: 1, marginTop: 0 }]}>Import from Apple Health / Strava (coming later)</Text>
      </Row>

      <View style={{ marginTop: 12 }}>
        <PrimaryButton label={saving ? 'Saving…' : 'Save day'} onPress={save} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 10 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  error: { color: colors.bad, fontSize: 13 },
});
