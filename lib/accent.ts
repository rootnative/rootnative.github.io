import { useThemeMode } from '@rootnative/core'
import { Platform, type ViewStyle } from 'react-native'

import { COLOR_TRANSITION } from './motion'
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
 * The CSS custom property that holds the stripe colour. A browser can't
 * animate a gradient, but it can animate a registered colour property inside
 * one, so `app/+html.tsx` writes `STRIPE_PROPERTY_CSS` into the page.
 */
const STRIPE_PROPERTY = '--stripe-color'
export const STRIPE_PROPERTY_CSS = `@property ${STRIPE_PROPERTY} { syntax: '<color>'; inherits: false; initial-value: transparent; }`

/**
 * Diagonal stripes over the background colour of an element, as on a hazard
 * decal. They run parallel to the chisel cut.
 *
 * Each second band is transparent, so the background colour shows there. A
 * change of the stripe colour or of the background colour fades over
 * `COLOR_TRANSITION`, so a hover darkens the button smoothly.
 */
export function stripes(color: string): ViewStyle {
  if (Platform.OS !== 'web') {
    return {}
  }
  return {
    [STRIPE_PROPERTY]: color,
    backgroundImage: `repeating-linear-gradient(135deg, transparent 0 ${STRIPE}px, var(${STRIPE_PROPERTY}) ${STRIPE}px ${STRIPE * 2}px)`,
    transition: `${STRIPE_PROPERTY} ${COLOR_TRANSITION}, background-color ${COLOR_TRANSITION}`,
  } as unknown as ViewStyle
}
