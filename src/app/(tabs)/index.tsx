import { router } from 'expo-router';
import { ChevronDown, ChevronRight, CirclePlus, Plus, WifiOff } from 'lucide-react-native';
import { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, Label, Notice, PrimaryButton, Rule, TextLink, Thumb } from '@/components/ui';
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
  plural,
  seasonOf,
  todayISO,
} from '@/lib/gear';
import { colors, gutter, radius, touch, type } from '@/lib/theme';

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
          <Pressable onPress={() => router.push(`/gear/${board.id}`)} style={{ gap: 4 }}>
            {board.photoUrl && (
              <Image source={{ uri: board.photoUrl }} style={styles.heroPhoto} resizeMode="cover" />
            )}
            <Text style={type.h2}>{gearName(board)}{board.size ? ` ${board.size}` : ''}</Text>
            <View style={styles.heroNumber}>
              <Text style={type.hero}>{boardDays}</Text>
              <Text style={[type.label, { marginBottom: 12 }]}>days on{'\n'}this board</Text>
            </View>
          </Pressable>
        ) : (
          <TextLink label="Add a board" onPress={() => router.push('/gear/new?type=board')} />
        )}

        {board &&
          due.map((kind) => (
            <Text key={kind} style={[type.bodyStrong, { color: colors.orange }]}>
              {CARE_LABEL[kind]} due: {plural(daysSinceCare(board, kind, rideDays, care), 'day')} ridden since the last one.
            </Text>
          ))}

        <View style={{ marginTop: 4 }}>
          {(['bindings', 'boots'] as const).map((t) => {
            const g = setup[t];
            if (!g) return null;
            return (
              <Pressable key={t} onPress={() => router.push(`/gear/${g.id}`)} style={styles.setupLine}>
                <Text style={[type.small, { width: 76 }]}>{t === 'bindings' ? 'Bindings' : 'Boots'}</Text>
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
            <Label>{cat.label}</Label>
            <Rule style={{ marginTop: 8 }} />
            {items.map((g) => (
              <GearRow key={g.id} gear={g} days={daysUsed(g, rideDays)} due={careDue(g, rideDays, care).length > 0} />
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
          {showRetired && retired.map((g) => <GearRow key={g.id} gear={g} days={daysUsed(g, rideDays)} muted />)}
        </View>
      )}
    </ScrollView>
  );
}

function GearRow({ gear: g, days, due, muted }: { gear: Gear; days: number; due?: boolean; muted?: boolean }) {
  return (
    <Pressable onPress={() => router.push(`/gear/${g.id}`)} style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}>
      <Thumb gear={g} />
      <View style={{ flex: 1 }}>
        <Text style={[type.bodyStrong, muted && { color: colors.muted }]} numberOfLines={1}>
          {gearName(g)}
        </Text>
        <Text style={type.monoSmall}>
          {[g.size, g.modelYear].filter(Boolean).join(' · ')}
          {due ? <Text style={{ color: colors.orange }}>  · care due</Text> : null}
        </Text>
      </View>
      <Text style={[type.mono, muted && { color: colors.muted }]}>{days}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: { padding: gutter, paddingBottom: 40 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  addGear: { minHeight: touch, flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 12 },
  hero: { marginTop: 28, marginBottom: 20, gap: 8 },
  heroPhoto: { width: '100%', aspectRatio: 4 / 3, borderRadius: radius, marginVertical: 8 },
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
    minHeight: 72,
    borderBottomWidth: StyleSheet.hairlineWidth * 2,
    borderBottomColor: colors.rule,
  },
  retiredToggle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: touch },
});
