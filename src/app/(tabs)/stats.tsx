import { router } from 'expo-router';
import { ChevronLeft, ChevronRight, CirclePlus } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, Label, PrimaryButton, Rule } from '@/components/ui';
import { useStore } from '@/data/store';
import { gearName, plural, seasonOf, seasonsIn, todayISO } from '@/lib/gear';
import { colors, fonts, gutter, touch, type, column } from '@/lib/theme';

const MONTHS = ['Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'];

export default function StatsScreen() {
  const { rideDays, gear, resorts } = useStore();
  const insets = useSafeAreaInsets();
  const today = todayISO();
  const seasons = seasonsIn(rideDays, today);
  const [season, setSeason] = useState(seasonOf(today));
  const [selectedBoard, setSelectedBoard] = useState<string | null>(null);
  const idx = seasons.indexOf(season);

  const days = rideDays.filter((r) => seasonOf(r.date) === season);

  const boards = gear
    .filter((g) => g.type === 'board')
    .map((g) => ({ g, n: days.filter((d) => d.gearIds.includes(g.id)).length }))
    .filter((b) => b.n > 0)
    .sort((a, b) => b.n - a.n);

  const months = MONTHS.map((label, i) => {
    const m = ((i + 8) % 12) + 1; // Sep=9 … Aug=8
    return { label, n: days.filter((d) => Number(d.date.slice(5, 7)) === m).length };
  });
  const firstMonth = months.findIndex((m) => m.n > 0);
  const lastMonth = months.length - 1 - [...months].reverse().findIndex((m) => m.n > 0);
  const shownMonths = firstMonth === -1 ? [] : months.slice(Math.min(firstMonth, 2), Math.max(lastMonth, 7) + 1);

  const resortCounts = resorts
    .map((r) => ({ r, n: days.filter((d) => d.resortId === r.id).length }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n);

  const maxBoard = Math.max(1, ...boards.map((b) => b.n));
  const maxMonth = Math.max(1, ...months.map((m) => m.n));

  return (
    <ScrollView contentContainerStyle={[styles.page, { paddingTop: insets.top + 20 }]}>
      <Text style={type.title}>Stats</Text>

      {/* Season switcher */}
      <View style={styles.switcher}>
        <Pressable
          accessibilityLabel="Previous season"
          onPress={() => idx > 0 && setSeason(seasons[idx - 1])}
          style={styles.chev}
        >
          <Icon icon={ChevronLeft} size={24} color={idx > 0 ? colors.ink : colors.rule} />
        </Pressable>
        <Text style={[type.mono, { fontSize: 18 }]}>Season {season}</Text>
        <Pressable
          accessibilityLabel="Next season"
          onPress={() => idx < seasons.length - 1 && setSeason(seasons[idx + 1])}
          style={styles.chev}
        >
          <Icon icon={ChevronRight} size={24} color={idx < seasons.length - 1 ? colors.ink : colors.rule} />
        </Pressable>
      </View>

      {days.length === 0 ? (
        <View style={{ marginTop: 24, gap: 16 }}>
          <Text style={type.body}>No days logged this season.</Text>
          {season === seasonOf(today) && (
            <PrimaryButton label="Log a day" icon={CirclePlus} onPress={() => router.navigate('/log')} />
          )}
        </View>
      ) : (
        <>
          {/* Hero */}
          <View style={styles.heroNumber}>
            <Text style={[type.hero, { fontSize: 120, lineHeight: 116, letterSpacing: -7 }]}>{days.length}</Text>
            <Text style={[type.label, { marginBottom: 16 }]}>days{'\n'}this season</Text>
          </View>

          <Section label="Days per board">
            {boards.map(({ g, n }) => (
              <Bar
                key={g.id}
                label={gearName(g)}
                n={n}
                max={maxBoard}
                selected={selectedBoard === g.id}
                onPress={() => setSelectedBoard(selectedBoard === g.id ? null : g.id)}
              />
            ))}
          </Section>

          <Section label="Days per month">
            <View style={styles.columns}>
              {shownMonths.map((m) => (
                <View key={m.label} style={styles.col}>
                  <Text style={[type.monoSmall, { color: m.n ? colors.ink : colors.muted }]}>{m.n || ''}</Text>
                  <View style={styles.colTrack}>
                    <View style={[styles.colFill, { height: `${(m.n / maxMonth) * 100}%` }]} />
                  </View>
                  <Text style={styles.colLabel}>{m.label}</Text>
                </View>
              ))}
            </View>
          </Section>

          <Section label={`Resorts · ${resortCounts.length}`}>
            {resortCounts.map(({ r, n }) => (
              <View key={r.id} style={styles.listRow}>
                <Text style={[type.body, { flex: 1 }]}>
                  {r.name}
                  <Text style={{ color: colors.muted }}> {r.region}</Text>
                </Text>
                <Text style={type.mono}>{plural(n, 'day')}</Text>
              </View>
            ))}
          </Section>
        </>
      )}
    </ScrollView>
  );
}

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={{ marginTop: 32 }}>
      <Label>{label}</Label>
      <Rule style={{ marginTop: 8, marginBottom: 8, backgroundColor: colors.ink, height: 1.5 }} />
      {children}
    </View>
  );
}

/** Ink bar on a #D9D7D0 track; orange only when selected. */
function Bar({ label, n, max, selected, narrow, onPress }: { label: string; n: number; max: number; selected?: boolean; narrow?: boolean; onPress?: () => void }) {
  const content = (
    <View style={styles.barRow}>
      <Text style={[type.body, { width: narrow ? 44 : '100%' }]} numberOfLines={1}>
        {label}
      </Text>
      <View style={[styles.barLine, !narrow && { width: '100%' }]}>
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${(n / max) * 100}%`, backgroundColor: selected ? colors.orange : colors.ink }]} />
        </View>
        <Text style={[type.mono, { width: 32, textAlign: 'right' }]}>{n}</Text>
      </View>
    </View>
  );
  return onPress ? (
    <Pressable accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress} style={{ minHeight: touch, justifyContent: 'center' }}>
      {content}
    </Pressable>
  ) : (
    content
  );
}

const styles = StyleSheet.create({
  page: { ...column, padding: gutter, paddingBottom: 48 },
  switcher: { flexDirection: 'row', alignItems: 'center', marginTop: 12, marginLeft: -12 },
  chev: { width: touch, height: touch, alignItems: 'center', justifyContent: 'center' },
  heroNumber: { flexDirection: 'row', alignItems: 'flex-end', gap: 12, marginTop: 16 },
  barRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, paddingVertical: 6 },
  barLine: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  track: { flex: 1, height: 14, backgroundColor: colors.rule, borderRadius: 2, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 2 },
  columns: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, height: 168, paddingTop: 8 },
  col: { flex: 1, alignItems: 'center', gap: 6, height: '100%', justifyContent: 'flex-end' },
  colTrack: { width: '100%', flex: 1, backgroundColor: colors.rule, borderRadius: 2, justifyContent: 'flex-end', overflow: 'hidden' },
  colFill: { width: '100%', backgroundColor: colors.ink },
  colLabel: { fontFamily: fonts.bodySemi, fontSize: 11, letterSpacing: 0.8, textTransform: 'uppercase', color: colors.muted },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: touch,
    borderBottomWidth: 1,
    borderBottomColor: colors.rule,
    fontFamily: fonts.body,
  },
});
