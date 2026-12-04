import { Platform, type ViewStyle } from 'react-native'

/** The size of the cut on the top-left and bottom-right corners, in points. */
export const CUT = { button: 12, card: 32 } as const

/**
 * Only the web has `clip-path`, and only the web output ships. On iOS and
 * Android the element keeps its square corners.
 */
const HAS_CLIP_PATH = Platform.OS === 'web'

/** A style that cuts the top-left and bottom-right corners of an element. */
export function chisel(cut: number): ViewStyle {
  if (!HAS_CLIP_PATH) {
    return {}
  }
  const far = `calc(100% - ${cut}px)`
  return {
    clipPath: `polygon(${cut}px 0, 100% 0, 100% ${far}, ${far} 100%, 0 100%, 0 ${cut}px)`,
  } as unknown as ViewStyle
}

/**
 * The cut of a surface that sits inside a chiselled frame of `width`, so the
 * frame shows the same width on the two diagonals as on the four sides.
 */
export function innerCut(cut: number, width: number) {
  return cut - width * (2 - Math.SQRT2)
}

/**
 * The two diagonal lines of a chiselled element that has a CSS border.
 *
 * `clip-path` removes the border at each cut and leaves an open edge. Each
 * line is a gradient square in a cut corner: half of it has the border colour,
 * and the clip keeps a strip of `width` along the diagonal.
 */
export function chiselOutline(cut: number, color: string, width: number): ViewStyle {
  if (!HAS_CLIP_PATH) {
    return {}
  }
  const size = `${cut + width * Math.SQRT2}px`
  return {
    backgroundImage: [
      `linear-gradient(135deg, ${color} 50%, transparent 50%)`,
      `linear-gradient(315deg, ${color} 50%, transparent 50%)`,
    ].join(', '),
    backgroundPosition: 'top left, bottom right',
    backgroundSize: `${size} ${size}`,
    backgroundRepeat: 'no-repeat',
    backgroundOrigin: 'border-box',
  } as unknown as ViewStyle
}
