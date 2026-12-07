import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Banner, GearIcon, Metric, Row, SectionLabel, StatusPill, text } from '@/components/ui';
import { useStore } from '@/data/store';
import type { CareKind } from '@/data/types';
import {
  CARE_INTERVALS,
  costPerDay,
  daysSinceCare,
  daysUsed,
  evoSearchUrl,
  formatDate,
  GEAR_LABEL,
  gearName,
  lastCare,
  lifeUsed,
  status,
} from '@/lib/gear';
import { colors, radius } from '@/lib/theme';

export default function GearDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { gear, rideDays, care, markCare } = useStore();
  const [careError, setCareError] = useState<string | null>(null);
  const g = gear.find((x) => x.id === id);

  if (!g) {
    return (
      <View style={styles.container}>
        <Text style={text.title}>That gear isn't in your quiver.</Text>
      </View>
    );
  }

  const used = daysUsed(g, rideDays);
  const cpd = costPerDay(g, rideDays);
  const life = lifeUsed(g, rideDays);
  const st = status(g, rideDays, care);
  const seasons = new Set(
    rideDays.filter((r) => r.gearIds.includes(g.id)).map((r) => seasonOf(r.date)),
  ).size + (g.priorDays > 0 ? 1 : 0);
  const intervals = CARE_INTERVALS[g.type] ?? {};
  const careKinds = Object.keys(intervals) as CareKind[];

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Stack.Screen options={{ title: gearName(g) }} />

      <View style={styles.hero}>
        <GearIcon type={g.type} />
        <Text style={text.sub}>Photo coming soon</Text>
      </View>

      <View style={styles.metrics}>
        <Metric value={String(used)} label="days" />
        <Metric value={cpd ? `$${Math.round(cpd)}` : 'n/a'} label="per day" />
        <Metric value={String(seasons)} label={seasons === 1 ? 'season' : 'seasons'} />
      </View>

      <View style={{ gap: 6 }}>
        <View style={styles.between}>
          <Text style={text.sub}>Life used (est. {g.estLifespanDays} days)</Text>
          <Text style={text.sub}>{Math.round(life * 100)}%</Text>
        </View>
        <View style={styles.track}>
          <View
            style={[
              styles.fill,
              { width: `${Math.round(life * 100)}%`, backgroundColor: st === 'replace' ? colors.bad : colors.accent },
            ]}
          />
        </View>
      </View>

      {st === 'replace' && (
        <>
          <Banner tone="bad" icon="alert-circle-outline">
            {GEAR_LABEL[g.type]} at {used} days. These usually last about {g.estLifespanDays}.
          </Banner>
          <Row onPress={() => Linking.openURL(evoSearchUrl(`${g.brand} ${g.model}`))}>
            <Ionicons name="bag-outline" size={20} color={colors.accent} />
            <Text style={[text.title, { flex: 1, color: colors.accent }]}>Find a replacement at evo</Text>
            <Ionicons name="open-outline" size={18} color={colors.accent} />
          </Row>
        </>
      )}

      {careKinds.length > 0 && <SectionLabel>Care</SectionLabel>}
      {careKinds.map((kind) => {
        const since = daysSinceCare(g, kind, rideDays, care);
        const last = lastCare(g, kind, care);
        const due = since >= (intervals[kind] ?? Infinity);
        return (
          <Row key={kind}>
            <Ionicons
              name={kind === 'wax' ? 'water-outline' : 'construct-outline'}
              size={20}
              color={due ? colors.warn : colors.textSecondary}
            />
            <View style={{ flex: 1 }}>
              <Text style={text.title}>{kind === 'wax' ? 'Wax' : 'Edge tune'}</Text>
              <Text style={text.sub}>
                {since} ride {since === 1 ? 'day' : 'days'} since last
                {last ? ` · ${formatDate(last.doneAt, { month: 'short', day: 'numeric' })}` : ''}
              </Text>
            </View>
            {due ? (
              <Pressable
                onPress={() => {
                  setCareError(null);
                  markCare(g.id, kind).catch((e) => setCareError(e instanceof Error ? e.message : "Couldn't save"));
                }}
                style={styles.doneBtn}
              >
                <Text style={styles.doneText}>Mark done</Text>
              </Pressable>
            ) : (
              <StatusPill status="good" label="OK" />
            )}
          </Row>
        );
      })}

      {careError && <Text style={{ color: colors.bad, fontSize: 13 }}>{careError}</Text>}

      <Text style={[text.sub, { marginTop: 8 }]}>
        {[
          GEAR_LABEL[g.type],
          g.size && `Size ${g.size}`,
          g.price && `$${g.price}`,
          g.purchasedAt && `Bought ${formatDate(g.purchasedAt, { month: 'short', year: 'numeric' })}`,
        ]
          .filter(Boolean)
          .join(' · ')}
      </Text>

      <Pressable onPress={() => router.back()} style={{ alignSelf: 'flex-start', paddingVertical: 8 }}>
        <Text style={{ color: colors.accent }}>Back to quiver</Text>
      </Pressable>
    </ScrollView>
  );
}

/** Season label: Sep–Aug, e.g. 2026-12-01 → "26/27". */
function seasonOf(iso: string): string {
  const [y, m] = iso.split('-').map(Number);
  const start = m >= 9 ? y : y - 1;
  return `${start % 100}/${(start + 1) % 100}`;
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 12 },
  hero: {
    height: 120,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  metrics: { flexDirection: 'row', gap: 8 },
  between: { flexDirection: 'row', justifyContent: 'space-between' },
  track: { height: 8, borderRadius: 4, backgroundColor: colors.border, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 4 },
  doneBtn: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  doneText: { fontSize: 13, color: colors.text, fontWeight: '500' },
});
