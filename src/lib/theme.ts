import { StyleSheet } from 'react-native';

/** Design guardrails: Supernova vault, 01 Projects/Worn Sports/Design Guardrails. */
export const colors = {
  snow: '#F4F3EF',
  ink: '#111315',
  /** Only for Log a day, the active tab, and maintenance that's due. */
  orange: '#FF5B1F',
  muted: '#6B6E70',
  rule: '#D9D7D0',
  /** Form validation only. */
  invalid: '#B3261E',
};

export const fonts = {
  heading: 'Archivo_900Black',
  headingBold: 'Archivo_800ExtraBold',
  body: 'IBMPlexSans_400Regular',
  bodyMedium: 'IBMPlexSans_500Medium',
  bodySemi: 'IBMPlexSans_600SemiBold',
  mono: 'IBMPlexMono_400Regular',
  monoMedium: 'IBMPlexMono_500Medium',
  monoSemi: 'IBMPlexMono_600SemiBold',
};

export const radius = 3;
export const touch = 48;
export const gutter = 20;

export const type = StyleSheet.create({
  title: { fontFamily: fonts.heading, fontSize: 34, letterSpacing: -1, color: colors.ink, textTransform: 'uppercase' },
  h2: { fontFamily: fonts.headingBold, fontSize: 22, letterSpacing: -0.4, color: colors.ink },
  label: {
    fontFamily: fonts.bodySemi,
    fontSize: 12,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    color: colors.muted,
  },
  body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 24, color: colors.ink },
  bodyStrong: { fontFamily: fonts.bodyMedium, fontSize: 16, lineHeight: 22, color: colors.ink },
  small: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.muted },
  mono: { fontFamily: fonts.monoMedium, fontSize: 16, color: colors.ink },
  monoSmall: { fontFamily: fonts.mono, fontSize: 13, color: colors.muted },
  hero: { fontFamily: fonts.monoSemi, fontSize: 72, lineHeight: 76, letterSpacing: -3, color: colors.ink },
});
