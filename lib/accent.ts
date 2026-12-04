import { useThemeMode } from '@rootnative/core'
import { Platform, type ViewStyle } from 'react-native'

import { ACCENTS, type Accent } from './theme'

/**
 * The colours of the raised elements in the current scheme, from the palette
 * of `lib/theme.ts`. A side face near the colour of the page has no edge, and
 * the element then looks flat, so each palette keeps a strong edge.
 */
export function useAccent(): Accent {
  const { scheme } = useThemeMode()
  return scheme === 'dark' ? ACCENTS.dark : ACCENTS.light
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
