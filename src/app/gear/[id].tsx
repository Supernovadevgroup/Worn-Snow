import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Camera, Pencil } from 'lucide-react-native';
import { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button, Field, Icon, Label, Rule, SpecRow, TextLink } from '@/components/ui';
import { useStore } from '@/data/store';
import type { CareKind, Gear } from '@/data/types';
import {
  CARE_INTERVALS,
  CARE_LABEL,
  daysSinceCare,
  daysUsed,
  formatDate,
  GEAR_LABEL,
  gearName,
  lastCare,
  lifeUsed,
  money,
  needsReplacement,
  plural,
} from '@/lib/gear';
import { colors, gutter, radius, touch, type } from '@/lib/theme';

export default function GearDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { gear, rideDays, care, resorts, markCare, setRetired, updateGear } = useStore();
  const g = gear.find((x) => x.id === id);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [notes, setNotes] = useState(g?.notes ?? '');
  const [notesState, setNotesState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [showAllDays, setShowAllDays] = useState(false);

  if (!g) {
    return (
      <View style={styles.page}>
        <Text style={type.body}>This gear isn’t in your locker anymore.</Text>
        <TextLink label="Back to locker" onPress={() => router.navigate('/')} />
      </View>
    );
  }

  const used = daysUsed(g, rideDays);
  const intervals = CARE_INTERVALS[g.type] ?? {};
  const careKinds = Object.keys(intervals) as CareKind[];
  const daysOnIt = [...rideDays].filter((r) => r.gearIds.includes(g.id)).sort((a, b) => b.date.localeCompare(a.date));
  const resortName = (rid: string) => resorts.find((r) => r.id === rid)?.name ?? 'Unknown resort';
  const noun = g.type === 'board' ? 'this board' : `these ${GEAR_LABEL[g.type].toLowerCase()}`;
  const retireLabel = g.type === 'board' ? 'Retire board' : `Retire ${GEAR_LABEL[g.type].toLowerCase()}`;

  const wax = g.type === 'board' ? lastCare(g, 'wax', care) : undefined;
  const summary =
    `${plural(used, 'day')} on ${noun}.` +
    (g.type === 'board'
      ? wax
        ? ` Last waxed ${plural(daysSinceCare(g, 'wax', rideDays, care), 'ride day')} ago.`
        : ' No wax logged yet.'
      : '');

  const run = async (key: string, fn: () => Promise<void>) => {
    setActionError(null);
    setBusy(key);
    try {
      await fn();
    } catch {
      setActionError("Couldn't save that. Check your connection and try again.");
    } finally {
      setBusy(null);
    }
  };

  const saveNotes = async () => {
    if ((g.notes ?? '') === notes.trim()) return;
    setNotesState('saving');
    try {
      await updateGear(g.id, { notes });
      setNotesState('saved');
    } catch {
      setNotesState('idle');
      setActionError("Couldn't save your notes. Check your connection and try again.");
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
      <Stack.Screen
        options={{
          title: '',
          headerRight: () => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Edit gear"
              onPress={() => router.push(`/gear/edit?id=${g.id}`)}
              style={styles.headerBtn}
            >
              <Icon icon={Pencil} size={20} />
              <Text style={type.bodyStrong}>Edit</Text>
            </Pressable>
          ),
        }}
      />

      {g.photoUrl ? (
        <Image source={{ uri: g.photoUrl }} style={styles.photo} resizeMode="cover" />
      ) : (
        <Pressable onPress={() => router.push(`/gear/edit?id=${g.id}`)} style={[styles.photo, styles.photoEmpty]}>
          <Icon icon={Camera} color={colors.muted} />
          <Text style={type.small}>Add a photo</Text>
        </Pressable>
      )}

      <View style={{ gap: 2 }}>
        <Label>{GEAR_LABEL[g.type]}{g.retiredAt ? ' · Retired' : ''}</Label>
        <Text style={[type.title, { fontSize: 30 }]}>{gearName(g)}</Text>
        <Text style={type.monoSmall}>
          {[g.size && `Size ${g.size}`, g.modelYear].filter(Boolean).join(' · ')}
        </Text>
      </View>

      {/* Hero stat */}
      <View style={{ marginTop: 8 }}>
        <View style={styles.heroNumber}>
          <Text style={type.hero}>{used}</Text>
          <Text style={[type.label, { marginBottom: 12 }]}>days{'\n'}ridden</Text>
        </View>
        <Text style={type.body}>{summary}</Text>
      </View>

      {actionError && <Text style={[type.body, { marginTop: 8 }]}>{actionError}</Text>}

      {/* Spec sheet */}
      <Section label="Specs">
        <SpecSheet g={g} used={used} life={lifeUsed(g, rideDays)} />
      </Section>

      {/* Maintenance */}
      {careKinds.length > 0 && !g.retiredAt && (
        <Section label="Maintenance">
          {careKinds.map((kind) => {
            const since = daysSinceCare(g, kind, rideDays, care);
            const last = lastCare(g, kind, care);
            const due = since >= (intervals[kind] ?? Infinity);
            return (
              <View key={kind} style={styles.careRow}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[type.bodyStrong, due && { color: colors.orange }]}>
                    {CARE_LABEL[kind]}
                    {due ? ' due' : ''}
                  </Text>
                  <Text style={[type.monoSmall, due && { color: colors.orange }]}>
                    {last ? `Last ${formatDate(last.doneAt, { month: 'short', day: 'numeric' })} · ` : 'Never logged · '}
                    {plural(since, 'day')} since · every {intervals[kind]}
                  </Text>
                </View>
                <Button
                  label={busy === kind ? 'Saving…' : kind === 'wax' ? 'Mark as waxed' : 'Mark as tuned'}
                  busy={busy === kind}
                  onPress={() => run(kind, () => markCare(g.id, kind))}
                />
              </View>
            );
          })}
        </Section>
      )}

      {/* History */}
      <Section label={`Days on ${noun}`}>
        {daysOnIt.length === 0 ? (
          <Text style={type.small}>
            {g.priorDays > 0
              ? `No days logged in the app yet. ${plural(g.priorDays, 'day')} counted from before you added it.`
              : 'No days logged on it yet.'}
          </Text>
        ) : (
          <>
            {(showAllDays ? daysOnIt : daysOnIt.slice(0, 6)).map((d) => (
              <View key={d.id} style={styles.historyRow}>
                <Text style={[type.mono, { width: 112 }]}>{formatDate(d.date, { weekday: 'short', month: 'short', day: 'numeric' })}</Text>
                <Text style={[type.body, { flex: 1 }]} numberOfLines={1}>
                  {resortName(d.resortId)}
                  {d.conditions ? <Text style={{ color: colors.muted }}> · {d.conditions}</Text> : null}
                </Text>
              </View>
            ))}
            {daysOnIt.length > 6 && (
              <TextLink
                label={showAllDays ? 'Show fewer' : `Show all ${daysOnIt.length} days`}
                onPress={() => setShowAllDays((v) => !v)}
              />
            )}
          </>
        )}
      </Section>

      {/* Notes */}
      <View style={{ marginTop: 32 }}>
        <Field
          label="Notes"
          value={notes}
          onChangeText={(v) => {
            setNotes(v);
            setNotesState('idle');
          }}
          onBlur={saveNotes}
          placeholder="Stance 22.5 in, +15/-9. Base gouge near the tail from Snowshoe rocks."
          multiline
          hint={notesState === 'saving' ? 'Saving…' : notesState === 'saved' ? 'Saved.' : 'Saves when you tap away.'}
        />
      </View>

      {/* Actions */}
      <View style={{ marginTop: 28, gap: 4 }}>
        {needsReplacement(g, rideDays) && (
          <TextLink label="Find a replacement" onPress={() => router.push(`/replace?id=${g.id}`)} />
        )}
        <TextLink
          label={busy === 'retire' ? 'Saving…' : g.retiredAt ? 'Put back in locker' : retireLabel}
          color={colors.muted}
          onPress={() => run('retire', () => setRetired(g.id, !g.retiredAt))}
        />
      </View>
    </ScrollView>
  );
}

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={{ marginTop: 32 }}>
      <Label>{label}</Label>
      <Rule style={{ marginTop: 8 }} />
      {children}
    </View>
  );
}

function SpecSheet({ g, used, life }: { g: Gear; used: number; life: number }) {
  const rows: [string, string | undefined][] = [
    [g.type === 'board' ? 'Length' : 'Size', g.size],
    ['Waist', g.waist],
    ['Flex', g.flex ? `${g.flex}/10` : undefined],
    ['Profile', g.profile],
    ['Model year', g.modelYear ? String(g.modelYear) : undefined],
    ['Purchased', g.purchasedAt ? formatDate(g.purchasedAt, { month: 'short', day: 'numeric', year: 'numeric' }) : undefined],
    ['Price paid', g.price != null ? money(g.price) : undefined],
    ['Cost per day', g.price != null && used > 0 ? money(g.price / used) : undefined],
    ['Expected life', `${g.estLifespanDays} days · ${Math.round(life * 100)}% used`],
  ];
  return (
    <>
      {rows
        .filter(([, v]) => v)
        .map(([k, v]) => (
          <SpecRow key={k} k={k} v={v!} />
        ))}
    </>
  );
}

const styles = StyleSheet.create({
  page: { padding: gutter, paddingBottom: 48, gap: 12 },
  headerBtn: { minHeight: touch, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 8 },
  photo: { width: '100%', aspectRatio: 4 / 3, borderRadius: radius },
  photoEmpty: { backgroundColor: colors.rule, alignItems: 'center', justifyContent: 'center', gap: 6 },
  heroNumber: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
  careRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth * 2,
    borderBottomColor: colors.rule,
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 44,
    borderBottomWidth: StyleSheet.hairlineWidth * 2,
    borderBottomColor: colors.rule,
  },
});
