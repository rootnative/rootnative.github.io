import { useTheme, useThemeMode } from '@rootnative/core'
import { Platform, type ViewStyle } from 'react-native'

/**
 * The colours of the raised elements.
 *
 * The theme has each of these blues under a different role in each scheme, so
 * one hook names them. Text and thin lines keep `primary`.
 */
export function useAccent() {
  const { colors } = useTheme()
  const { scheme } = useThemeMode()
  const dark = scheme === 'dark'

  return {
    /**
     * The face of a main button and its stripes: two deep blues, one tone
     * apart, the same pair in each scheme. A larger step between them makes
     * the label hard to read.
     */
    accent: dark ? colors.primaryContainer : colors.onPrimaryContainer,
    accentStripe: dark ? colors.inversePrimary : colors.primary,
    onAccent: dark ? colors.onPrimaryContainer : colors.onPrimary,
    /** The side faces of a main button and of the hero panel: the pastel blue. */
    accentSide: dark ? colors.primary : colors.inversePrimary,
    /** The face of the hero panel, and the darker blue of the parts in it. */
    panel: dark ? colors.primaryContainer : colors.primary,
    onPanel: dark ? colors.onPrimaryContainer : colors.onPrimary,
    panelShade: dark ? colors.inversePrimary : colors.onPrimaryContainer,
    /** The face of a quiet button: a pale blue. An outlined button has the surface colour. */
    soft: colors.primaryContainer,
    onSoft: colors.onPrimaryContainer,
    /**
     * The border and the side faces of a quiet or outlined button: the blue
     * with the most contrast to the page, deep on the light page and pastel on
     * the dark one. A side face near the colour of the page has no edge, and
     * the button then looks flat.
     */
    line: colors.primary,
  }
}

/** The width of one stripe, in points. */
const STRIPE = 22

/**
 * Diagonal stripes over the background colour of an element, as on a hazard
 * decal. They run parallel to the chisel cut.
 *
 * Each second band is transparent, so the background colour shows there. A
 * button animates that colour on hover and on press, and the change stays in
 * view between the stripes.
 */
export function stripes(color: string): ViewStyle {
  if (Platform.OS !== 'web') {
    return {}
  }
  return {
    backgroundImage: `repeating-linear-gradient(135deg, transparent 0 ${STRIPE}px, ${color} ${STRIPE}px ${STRIPE * 2}px)`,
  } as unknown as ViewStyle
}
