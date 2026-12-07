import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps, ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';

import type { GearType } from '@/data/types';
import type { GearStatus } from '@/lib/gear';
import { colors, radius } from '@/lib/theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export const GEAR_ICON: Record<GearType, IconName> = {
  board: 'snow-outline',
  bindings: 'link-outline',
  boots: 'footsteps-outline',
  goggles: 'glasses-outline',
  outerwear: 'shirt-outline',
};

export function GearIcon({ type }: { type: GearType }) {
  return (
    <View style={s.icon}>
      <Ionicons name={GEAR_ICON[type]} size={20} color={colors.textSecondary} />
    </View>
  );
}

const STATUS: Record<GearStatus, { label: string; fg: string; bg: string }> = {
  good: { label: 'Good', fg: colors.good, bg: colors.goodBg },
  care: { label: 'Care due', fg: colors.warn, bg: colors.warnBg },
  replace: { label: 'Replace soon', fg: colors.bad, bg: colors.badBg },
};

export function StatusPill({ status, label }: { status: GearStatus; label?: string }) {
  const st = STATUS[status];
  return (
    <View style={[s.pill, { backgroundColor: st.bg }]}>
      <Text style={[s.pillText, { color: st.fg }]}>{label ?? st.label}</Text>
    </View>
  );
}

export function Row({ children, onPress, style }: { children: ReactNode; onPress?: () => void; style?: ViewStyle }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [s.row, style, pressed && { opacity: 0.7 }]}
    >
      {children}
    </Pressable>
  );
}

export function Banner({ tone, icon, children }: { tone: 'warn' | 'bad'; icon: IconName; children: ReactNode }) {
  const fg = tone === 'warn' ? colors.warn : colors.bad;
  const bg = tone === 'warn' ? colors.warnBg : colors.badBg;
  return (
    <View style={[s.banner, { backgroundColor: bg }]}>
      <Ionicons name={icon} size={18} color={fg} />
      <Text style={[s.small, { color: fg, flex: 1 }]}>{children}</Text>
    </View>
  );
}

export function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      style={[s.chip, selected && s.chipOn]}
    >
      <Text style={[s.chipText, selected && { color: colors.accent }]}>{label}</Text>
    </Pressable>
  );
}

export function PrimaryButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s.primary, pressed && { opacity: 0.85 }]}>
      <Text style={s.primaryText}>{label}</Text>
    </Pressable>
  );
}

export function Metric({ value, label }: { value: string; label: string }) {
  return (
    <View style={s.metric}>
      <Text style={s.metricValue}>{value}</Text>
      <Text style={s.small}>{label}</Text>
    </View>
  );
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return <Text style={s.section}>{children}</Text>;
}

export const text = StyleSheet.create({
  title: { fontSize: 15, fontWeight: '600', color: colors.text },
  sub: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
});

const s = StyleSheet.create({
  icon: {
    width: 38,
    height: 38,
    borderRadius: radius.sm,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.sm },
  pillText: { fontSize: 11, fontWeight: '600' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: 12,
  },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: radius.md, padding: 12 },
  small: { fontSize: 12, color: colors.textSecondary },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  chipOn: { backgroundColor: colors.accentBg, borderColor: colors.accent },
  chipText: { fontSize: 13, color: colors.text },
  primary: { backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 14, alignItems: 'center' },
  primaryText: { color: colors.onPrimary, fontSize: 15, fontWeight: '600' },
  metric: { flex: 1, backgroundColor: colors.card, borderRadius: radius.md, padding: 12, alignItems: 'center' },
  metricValue: { fontSize: 20, fontWeight: '600', color: colors.text },
  section: { fontSize: 13, fontWeight: '600', color: colors.textSecondary, marginTop: 8 },
});
