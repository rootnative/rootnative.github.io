import { Platform, type ViewStyle } from 'react-native'

/** How far the side faces of a raised element reach, down and to the right, in points. */
export const DEPTH = { button: 4, tile: 3, card: 8, panel: 12 } as const

/** The side faces are a CSS filter, which only the web has. */
export const HAS_DEPTH = Platform.OS === 'web'

/**
 * A filter that gives what it holds two solid side faces.
 *
 * Each `drop-shadow` of the chain copies the result of the one before it by
 * one pixel, so the chain sweeps the shape along the diagonal. One shadow at
 * the full offset is only a second copy of the shape: it leaves a gap at the
 * two corners that the sweep fills.
 *
 * Put it on the parent of a view with a `clip-path`. On the clipped view
 * itself, the clip removes the shadow.
 */
export function extrusion(depth: number, color: string): ViewStyle {
  if (!HAS_DEPTH) {
    return {}
  }
  return {
    filter: Array.from({ length: depth }, () => `drop-shadow(1px 1px 0 ${color})`).join(' '),
  } as unknown as ViewStyle
}
