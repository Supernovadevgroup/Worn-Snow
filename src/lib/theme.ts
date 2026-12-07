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
  /** Archivo Condensed (wdth 75), bundled in assets/fonts. */
  heading: 'ArchivoCondensed_900Black',
  headingBold: 'ArchivoCondensed_800ExtraBold',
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

/** Content column: full width on phones, capped and centered on tablets and web. */
export const column = { width: '100%' as const, maxWidth: 620, alignSelf: 'center' as const };

export const type = StyleSheet.create({
  title: { fontFamily: fonts.heading, fontSize: 40, letterSpacing: -0.5, color: colors.ink, textTransform: 'uppercase' },
  h2: { fontFamily: fonts.headingBold, fontSize: 26, letterSpacing: -0.2, color: colors.ink },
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
  hero: { fontFamily: fonts.monoSemi, fontSize: 88, lineHeight: 88, letterSpacing: -5, color: colors.ink },
});
