import { router } from 'expo-router';
import { ChevronDown, ChevronRight, CirclePlus, Plus, WifiOff } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, Label, Meter, Notice, PhotoBlock, PrimaryButton, Rule, TextLink, Thumb } from '@/components/ui';
import { useStore } from '@/data/store';
import type { Gear } from '@/data/types';
import {
  CARE_LABEL,
  CATEGORIES,
  careDue,
  currentSetup,
  daysSinceCare,
  daysUsed,
  gearName,
  lifeUsed,
  plural,
  seasonOf,
  todayISO,
} from '@/lib/gear';
import { colors, column, fonts, gutter, touch, type } from '@/lib/theme';

export default function LockerScreen() {
  const { gear, rideDays, care, offline, pendingCount, loadSample } = useStore();
  const insets = useSafeAreaInsets();
  const [showRetired, setShowRetired] = useState(false);
  const [sample, setSample] = useState<'idle' | 'loading' | string>('idle');

  const active = gear.filter((g) => !g.retiredAt);
  const retired = gear.filter((g) => g.retiredAt);
  const setup = currentSetup(gear, rideDays);
  const season = seasonOf(todayISO());

  if (gear.length === 0) {
    return (
      <ScrollView contentContainerStyle={[styles.page, { paddingTop: insets.top + 20 }]}>
        <Text style={type.title}>Locker</Text>
        <Text style={[type.body, { marginTop: 24 }]}>No gear yet.</Text>
        <View style={{ marginTop: 16, gap: 4 }}>
          <PrimaryButton label="Add your first board" icon={Plus} onPress={() => router.push('/gear/new?type=board')} />
          <TextLink
            label={sample === 'loading' ? 'Loading sample gear…' : 'Load sample gear instead'}
            onPress={async () => {
              if (sample === 'loading') return;
              setSample('loading');
              try {
                await loadSample();
                setSample('idle');
              } catch (e) {
                setSample(e instanceof Error ? e.message : 'unknown');
              }
            }}
          />
          {sample !== 'idle' && sample !== 'loading' && (
            <Text style={type.small}>Couldn’t load the sample. Check your connection and try again.</Text>
          )}
        </View>
      </ScrollView>
    );
  }

  const board = setup.board;
  const boardDays = board ? daysUsed(board, rideDays) : 0;
  const due = board ? careDue(board, rideDays, care) : [];

  return (
    <ScrollView contentContainerStyle={[styles.page, { paddingTop: insets.top + 20 }]}>
      <View style={styles.header}>
        <View>
          <Label>Season {season}</Label>
          <Text style={type.title}>Locker</Text>
        </View>
        <Pressable accessibilityRole="button" onPress={() => router.push('/gear/new')} style={styles.addGear}>
          <Icon icon={Plus} size={20} />
          <Text style={type.bodyStrong}>Add gear</Text>
        </Pressable>
      </View>

      {(offline || pendingCount > 0) && (
        <Notice icon={WifiOff}>
          {pendingCount > 0
            ? `${plural(pendingCount, 'day')} saved on this phone, will sync when you're back online.`
            : "You're offline. Showing what's saved on this phone."}
        </Notice>
      )}

      {/* Hero: current setup */}
      <View style={styles.hero}>
        <Label>Current setup</Label>
        {board ? (
          <Pressable onPress={() => router.push(`/gear/${board.id}`)} style={({ pressed }) => [{ gap: 10 }, pressed && { opacity: 0.85 }]}>
            <PhotoBlock gear={board} />
            <View style={styles.heroTitleRow}>
              <Text style={[type.h2, { flex: 1 }]} numberOfLines={1}>
                {gearName(board)}
              </Text>
              {board.size ? <Text style={type.mono}>{board.size}</Text> : null}
            </View>
            <View style={styles.heroNumber}>
              <Text style={type.hero}>{boardDays}</Text>
              <Text style={[type.label, { marginBottom: 14 }]}>days on{'\n'}this board</Text>
            </View>
            <View style={{ gap: 6 }}>
              <Meter value={lifeUsed(board, rideDays)} height={6} />
              <Text style={type.monoSmall}>
                {Math.round(lifeUsed(board, rideDays) * 100)}% of a ~{board.estLifespanDays}-day life
              </Text>
            </View>
          </Pressable>
        ) : (
          <TextLink label="Add a board" onPress={() => router.push('/gear/new?type=board')} />
        )}

        {board &&
          due.map((kind) => (
            <View key={kind} style={styles.dueLine}>
              <View style={styles.dueTick} />
              <Text style={[type.bodyStrong, { color: colors.orange, flex: 1 }]}>
                {CARE_LABEL[kind]} due. {plural(daysSinceCare(board, kind, rideDays, care), 'day')} ridden since the last one.
              </Text>
            </View>
          ))}

        <View style={{ marginTop: 4 }}>
          {(['bindings', 'boots'] as const).map((t) => {
            const g = setup[t];
            if (!g) return null;
            return (
              <Pressable key={t} onPress={() => router.push(`/gear/${g.id}`)} style={styles.setupLine}>
                <Text style={[type.label, { width: 84 }]}>{t === 'bindings' ? 'Bindings' : 'Boots'}</Text>
                <Text style={[type.bodyStrong, { flex: 1 }]} numberOfLines={1}>
                  {gearName(g)}
                </Text>
                <Text style={type.mono}>{daysUsed(g, rideDays)}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <PrimaryButton label="Log a day" icon={CirclePlus} onPress={() => router.navigate('/log')} />

      {/* All gear, grouped */}
      {CATEGORIES.map((cat) => {
        const items = active.filter((g) => cat.types.includes(g.type));
        if (items.length === 0) return null;
        return (
          <View key={cat.label} style={{ marginTop: 28 }}>
            <View style={styles.catHead}>
              <Label>{cat.label}</Label>
              <Text style={type.monoSmall}>{items.length}</Text>
            </View>
            <Rule style={{ marginTop: 8, backgroundColor: colors.ink, height: 1.5 }} />
            {items.map((g) => (
              <GearRow key={g.id} gear={g} days={daysUsed(g, rideDays)} life={lifeUsed(g, rideDays)} due={careDue(g, rideDays, care)[0]} />
            ))}
          </View>
        );
      })}

      {retired.length > 0 && (
        <View style={{ marginTop: 28 }}>
          <Pressable onPress={() => setShowRetired((v) => !v)} style={styles.retiredToggle} accessibilityRole="button">
            <Label>Retired ({retired.length})</Label>
            <Icon icon={showRetired ? ChevronDown : ChevronRight} size={20} color={colors.muted} />
          </Pressable>
          <Rule />
          {showRetired && retired.map((g) => <GearRow key={g.id} gear={g} days={daysUsed(g, rideDays)} life={lifeUsed(g, rideDays)} muted />)}
        </View>
      )}
    </ScrollView>
  );
}

function GearRow({ gear: g, days, life, due, muted }: { gear: Gear; days: number; life: number; due?: 'wax' | 'tune'; muted?: boolean }) {
  return (
    <Pressable onPress={() => router.push(`/gear/${g.id}`)} style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}>
      <Thumb gear={g} />
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={[type.bodyStrong, muted && { color: colors.muted }]} numberOfLines={1}>
          {gearName(g)}
        </Text>
        <Text style={type.monoSmall} numberOfLines={1}>
          {[g.size, g.modelYear].filter(Boolean).join(' · ') || ' '}
        </Text>
        <View style={{ marginTop: 3, maxWidth: 180 }}>
          <Meter value={life} height={3} />
        </View>
      </View>
      <View style={styles.rowRight}>
        <Text style={[styles.rowDays, muted && { color: colors.muted }]}>{days}</Text>
        {due ? (
          <Text style={styles.rowDue}>{due === 'wax' ? 'Wax due' : 'Tune due'}</Text>
        ) : (
          <Text style={styles.rowUnit}>days</Text>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: { ...column, padding: gutter, paddingBottom: 40 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  addGear: { minHeight: touch, flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 12 },
  hero: { marginTop: 28, marginBottom: 20, gap: 8 },
  heroTitleRow: { flexDirection: 'row', alignItems: 'baseline', gap: 12, marginTop: 6 },
  dueLine: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 4 },
  dueTick: { width: 4, alignSelf: 'stretch', backgroundColor: colors.orange, borderRadius: 1 },
  catHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  rowRight: { alignItems: 'flex-end', minWidth: 56 },
  rowDays: { fontFamily: fonts.monoSemi, fontSize: 22, color: colors.ink, letterSpacing: -0.5 },
  rowUnit: { fontFamily: fonts.mono, fontSize: 11, color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.8 },
  rowDue: { fontFamily: fonts.monoMedium, fontSize: 11, color: colors.orange, textTransform: 'uppercase', letterSpacing: 0.8 },
  heroNumber: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
  setupLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: touch,
    borderTopWidth: StyleSheet.hairlineWidth * 2,
    borderTopColor: colors.rule,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 80,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth * 2,
    borderBottomColor: colors.rule,
  },
  retiredToggle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: touch },
});
