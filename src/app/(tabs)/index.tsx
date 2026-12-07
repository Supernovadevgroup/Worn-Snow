import Ionicons from '@expo/vector-icons/Ionicons';
import { Link, router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Banner, GearIcon, PrimaryButton, Row, StatusPill, text } from '@/components/ui';
import { useStore } from '@/data/store';
import { careDue, daysSinceCare, daysUsed, GEAR_LABEL, gearName, status } from '@/lib/gear';
import { colors } from '@/lib/theme';

const SEASON_START = '2026-09-01';

export default function QuiverScreen() {
  const { gear, rideDays, care, loadSample } = useStore();
  const [sampleState, setSampleState] = useState<'idle' | 'loading' | string>('idle');
  const insets = useSafeAreaInsets();
  const active = gear.filter((g) => !g.retiredAt);
  const seasonDays = rideDays.filter((r) => r.date >= SEASON_START).length;

  const alerts = active.flatMap((g) => {
    const due = careDue(g, rideDays, care).map((kind) => ({
      key: `${g.id}-${kind}`,
      tone: 'warn' as const,
      icon: (kind === 'wax' ? 'water-outline' : 'construct-outline') as 'water-outline' | 'construct-outline',
      msg: `${gearName(g)} is due for ${kind === 'wax' ? 'a wax' : 'an edge tune'} (${daysSinceCare(g, kind, rideDays, care)} days since last)`,
    }));
    return due;
  });

  return (
    <ScrollView contentContainerStyle={[styles.container, { paddingTop: insets.top + 16 }]}>
      <View style={styles.header}>
        <View>
          <Text style={styles.kicker}>Season 26/27 · {seasonDays} days</Text>
          <Text style={styles.h1}>Your quiver</Text>
        </View>
        <Link href="/gear/new" asChild>
          <Pressable accessibilityLabel="Add gear" style={styles.add}>
            <Ionicons name="add" size={24} color={colors.text} />
          </Pressable>
        </Link>
      </View>

      {alerts.map((a) => (
        <Banner key={a.key} tone={a.tone} icon={a.icon}>
          {a.msg}
        </Banner>
      ))}

      {active.length === 0 ? (
        <View style={styles.empty}>
          <Text style={text.title}>Start your quiver</Text>
          <Text style={[text.sub, { textAlign: 'center' }]}>
            Add your board, bindings, and boots to track days, care, and when to replace them.
          </Text>
          <PrimaryButton label="Add gear" onPress={() => router.push('/gear/new')} />
          <Pressable
            disabled={sampleState === 'loading'}
            onPress={async () => {
              setSampleState('loading');
              try {
                await loadSample();
                setSampleState('idle');
              } catch (e) {
                setSampleState(e instanceof Error ? e.message : 'Something went wrong');
              }
            }}
          >
            <Text style={{ color: colors.accent, textAlign: 'center' }}>
              {sampleState === 'loading' ? 'Loading sample…' : 'Load a sample quiver'}
            </Text>
          </Pressable>
          {sampleState !== 'idle' && sampleState !== 'loading' && (
            <Text style={{ color: colors.bad, fontSize: 13, textAlign: 'center' }}>{sampleState}</Text>
          )}
        </View>
      ) : (
        active.map((g) => {
          const st = status(g, rideDays, care);
          const due = careDue(g, rideDays, care);
          const label = st === 'care' ? (due[0] === 'wax' ? 'Wax due' : 'Tune due') : undefined;
          return (
            <Row key={g.id} onPress={() => router.push(`/gear/${g.id}`)}>
              <GearIcon type={g.type} />
              <View style={{ flex: 1 }}>
                <Text style={text.title}>{gearName(g)}</Text>
                <Text style={text.sub}>
                  {GEAR_LABEL[g.type]} · {daysUsed(g, rideDays)} days
                </Text>
              </View>
              <StatusPill status={st} label={label} />
            </Row>
          );
        })
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 10 },
  empty: { backgroundColor: colors.card, borderRadius: 12, padding: 20, gap: 12, alignItems: 'stretch' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  kicker: { fontSize: 13, color: colors.textSecondary },
  h1: { fontSize: 28, fontWeight: '700', color: colors.text },
  add: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
});
