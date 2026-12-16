import { breakpoints } from '@rootnative/core'
import { Platform, type TextStyle } from 'react-native'

import { lightTheme } from './theme'

/** The font of a package name and a section number. */
export const MONO_FONT = Platform.select({
  ios: 'Menlo',
  android: 'monospace',
  default: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
})

type Breakpoint = keyof typeof breakpoints
type Variant = keyof typeof lightTheme.typography

/**
 * The font size and the line height of each wider variant of a breakpoint
 * map, as a style for the compact render of a title. The static HTML then has
 * the title size of each window width: rule 2 of the static-export rules.
 */
export function variantWidths(
  variants: Partial<Record<Breakpoint, Variant>> & { compact: Variant },
): TextStyle {
  const widths: Record<number, TextStyle> = {}
  let previous = variants.compact
  for (const breakpoint of Object.keys(breakpoints) as Breakpoint[]) {
    const variant = variants[breakpoint]
    if (variant === undefined || variant === previous) continue
    const { fontSize, lineHeight } = lightTheme.typography[variant]
    widths[breakpoints[breakpoint]] = { fontSize, lineHeight }
    previous = variant
  }
  return { unstable_minWidth: widths }
}
