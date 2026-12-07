import type { LucideIcon } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

import type { Gear } from '@/data/types';
import { colors, fonts, radius, touch, type } from '@/lib/theme';

/** Lucide only, stroke 1.5. */
export function Icon({ icon: I, size = 22, color = colors.ink }: { icon: LucideIcon; size?: number; color?: string }) {
  return <I size={size} color={color} strokeWidth={1.5} />;
}

export function Rule({ style }: { style?: ViewStyle }) {
  return <View style={[{ height: StyleSheet.hairlineWidth * 2, backgroundColor: colors.rule }, style]} />;
}

export function Label({ children, style }: { children: ReactNode; style?: TextStyle }) {
  return <Text style={[type.label, style]}>{children}</Text>;
}

/** Orange: reserved for the primary "Log a day" action. */
export function PrimaryButton({ label, onPress, icon, busy }: { label: string; onPress: () => void; icon?: LucideIcon; busy?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={busy ? undefined : onPress}
      style={({ pressed }) => [s.primary, (pressed || busy) && { opacity: 0.8 }]}
    >
      {icon && <Icon icon={icon} color={colors.ink} />}
      <Text style={s.primaryText}>{label}</Text>
    </Pressable>
  );
}

/** Ink outline: every other action. */
export function Button({ label, onPress, icon, busy, style }: { label: string; onPress: () => void; icon?: LucideIcon; busy?: boolean; style?: ViewStyle }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={busy ? undefined : onPress}
      style={({ pressed }) => [s.button, style, (pressed || busy) && { backgroundColor: colors.rule }]}
    >
      {icon && <Icon icon={icon} size={20} />}
      <Text style={s.buttonText}>{label}</Text>
    </Pressable>
  );
}

/** Solid ink: the secondary save action on a form. */
export function InkButton({ label, onPress, busy }: { label: string; onPress: () => void; busy?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={busy ? undefined : onPress}
      style={({ pressed }) => [s.ink, (pressed || busy) && { opacity: 0.85 }]}
    >
      <Text style={s.inkText}>{label}</Text>
    </Pressable>
  );
}

export function TextLink({ label, onPress, color = colors.ink }: { label: string; onPress: () => void; color?: string }) {
  return (
    <Pressable accessibilityRole="link" onPress={onPress} style={s.link} hitSlop={4}>
      <Text style={[type.bodyStrong, { color, textDecorationLine: 'underline' }]}>{label}</Text>
    </Pressable>
  );
}

/** Plain toggle button: ink when on. */
export function Toggle({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: on }}
      onPress={onPress}
      style={[s.toggle, on && s.toggleOn]}
    >
      <Text style={[s.toggleText, on && { color: colors.snow }]}>{label}</Text>
    </Pressable>
  );
}

export function Skeleton({ width = '100%', height = 16, style }: { width?: ViewStyle['width']; height?: number; style?: ViewStyle }) {
  return <View style={[{ width, height, backgroundColor: colors.rule, borderRadius: radius }, style]} />;
}

/** Label above, 1px border, orange focus ring, inline error. */
export function Field({ label, error, hint, style, ...input }: TextInputProps & { label: string; error?: string; hint?: string }) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <Label>{label}</Label>
      <TextInput
        {...input}
        accessibilityLabel={label}
        placeholderTextColor={colors.muted}
        onFocus={(e) => {
          setFocused(true);
          input.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          input.onBlur?.(e);
        }}
        style={[
          s.input,
          input.multiline && { minHeight: 96, textAlignVertical: 'top', paddingTop: 12 },
          focused && s.inputFocus,
          error ? { borderColor: colors.invalid } : null,
          style,
        ]}
      />
      {error ? <Text style={s.error}>{error}</Text> : hint ? <Text style={type.small}>{hint}</Text> : null}
    </View>
  );
}

const THUMB_CODE: Record<Gear['type'], string> = {
  board: 'BRD',
  bindings: 'BND',
  boots: 'BTS',
  helmet: 'HLM',
  goggles: 'GGL',
  outerwear: 'OUT',
};

/** Square photo, or the brand initial set like a catalog plate. */
export function Thumb({ gear, size = 56 }: { gear: Gear; size?: number }) {
  if (gear.photoUrl) {
    return <Image source={{ uri: gear.photoUrl }} style={{ width: size, height: size, borderRadius: radius }} />;
  }
  return (
    <View style={[s.thumb, { width: size, height: size }]}>
      <Text style={[s.thumbInitial, { fontSize: size * 0.62, lineHeight: size * 0.72 }]}>
        {gear.brand.trim().charAt(0).toUpperCase() || '?'}
      </Text>
      {size >= 48 && <Text style={s.thumbCode}>{THUMB_CODE[gear.type]}</Text>}
    </View>
  );
}

/**
 * Big photo, or an editorial stand-in: the brand name cropped huge across a snow-grey plate.
 * `onAdd` shows a quiet "Add a photo" link in the corner.
 */
export function PhotoBlock({ gear, aspect = 16 / 9, onAdd }: { gear: Gear; aspect?: number; onAdd?: () => void }) {
  if (gear.photoUrl) {
    return <Image source={{ uri: gear.photoUrl }} style={{ width: '100%', aspectRatio: aspect, borderRadius: radius }} resizeMode="cover" />;
  }
  return (
    <View style={[s.plate, { aspectRatio: aspect }]}>
      <Text style={s.plateMeta}>
        {[THUMB_CODE[gear.type], gear.size, gear.modelYear].filter(Boolean).join('  ·  ')}
      </Text>
      {/* Wide box + the plate's overflow:hidden crops the word cleanly at the edge (no ellipsis). */}
      <Text style={s.plateWord}>{gear.brand.toUpperCase()}</Text>
      {onAdd && (
        <Pressable accessibilityRole="button" onPress={onAdd} style={s.plateAdd} hitSlop={8}>
          <Text style={[type.small, { color: colors.ink, textDecorationLine: 'underline' }]}>Add a photo</Text>
        </Pressable>
      )}
    </View>
  );
}

/** Thin wear meter: ink on a #D9D7D0 track, orange once it's nearly used up. */
export function Meter({ value, height = 4, warnAt = 0.85 }: { value: number; height?: number; warnAt?: number }) {
  const v = Math.max(0, Math.min(1, value));
  return (
    <View style={{ height, backgroundColor: colors.rule, borderRadius: height / 2, overflow: 'hidden' }}>
      <View style={{ width: `${v * 100}%`, height: '100%', backgroundColor: v >= warnAt ? colors.orange : colors.ink }} />
    </View>
  );
}

/** Two-column spec-sheet row with a hairline under it. */
export function SpecRow({ k, v, tone }: { k: string; v: string; tone?: 'due' }) {
  return (
    <View style={s.spec}>
      <Text style={[type.small, { color: colors.muted, flex: 1 }]}>{k}</Text>
      <Text style={[type.mono, tone === 'due' && { color: colors.orange }, { textAlign: 'right', flexShrink: 1 }]}>{v}</Text>
    </View>
  );
}

/** Plain-ink notice for offline saves and errors. */
export function Notice({ icon, children }: { icon?: LucideIcon; children: ReactNode }) {
  return (
    <View style={s.notice}>
      {icon && <Icon icon={icon} size={18} color={colors.muted} />}
      <Text style={[type.small, { color: colors.ink, flex: 1 }]}>{children}</Text>
    </View>
  );
}

export const s = StyleSheet.create({
  primary: {
    minHeight: 64,
    backgroundColor: colors.orange,
    borderRadius: radius,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 16,
  },
  primaryText: { fontFamily: fonts.heading, fontSize: 18, letterSpacing: 0.2, color: colors.ink, textTransform: 'uppercase' },
  button: {
    minHeight: touch,
    borderWidth: 1,
    borderColor: colors.ink,
    borderRadius: radius,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
  },
  buttonText: { fontFamily: fonts.bodySemi, fontSize: 16, color: colors.ink },
  ink: { minHeight: 56, backgroundColor: colors.ink, borderRadius: radius, alignItems: 'center', justifyContent: 'center' },
  inkText: { fontFamily: fonts.bodySemi, fontSize: 16, color: colors.snow },
  link: { minHeight: touch, justifyContent: 'center', alignSelf: 'flex-start' },
  toggle: {
    minHeight: touch,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: colors.rule,
    borderRadius: radius,
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  toggleOn: { backgroundColor: colors.ink, borderColor: colors.ink },
  toggleText: { fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.ink },
  input: {
    minHeight: touch + 4,
    borderWidth: 1,
    borderColor: colors.ink,
    borderRadius: radius,
    paddingHorizontal: 12,
    fontFamily: fonts.body,
    fontSize: 16,
    color: colors.ink,
    backgroundColor: colors.snow,
  },
  inputFocus: { borderColor: colors.orange, borderWidth: 2, paddingHorizontal: 11 },
  error: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.invalid },
  spec: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    minHeight: 44,
    borderBottomWidth: StyleSheet.hairlineWidth * 2,
    borderBottomColor: colors.rule,
  },
  notice: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8 },
  thumb: {
    borderRadius: radius,
    backgroundColor: colors.rule,
    justifyContent: 'center',
    paddingLeft: 7,
    overflow: 'hidden',
  },
  thumbInitial: { fontFamily: fonts.heading, color: colors.ink, letterSpacing: -1 },
  thumbCode: { position: 'absolute', right: 4, bottom: 3, fontFamily: fonts.monoMedium, fontSize: 9, color: colors.muted },
  plate: {
    width: '100%',
    borderRadius: radius,
    backgroundColor: colors.rule,
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  plateMeta: { position: 'absolute', top: 12, left: 14, fontFamily: fonts.monoMedium, fontSize: 12, color: colors.muted, letterSpacing: 0.5 },
  plateWord: {
    fontFamily: fonts.heading,
    fontSize: 132,
    lineHeight: 120,
    letterSpacing: -4,
    color: colors.snow,
    marginLeft: -6,
    marginBottom: -18,
    width: 1600,
  },
  plateAdd: { position: 'absolute', top: 6, right: 12, minHeight: 32, justifyContent: 'center' },
});
