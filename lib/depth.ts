import { Platform, type ViewStyle } from 'react-native'

/** How far the side faces of a raised element reach, down and to the right, in points. */
export const DEPTH = { button: 4, tile: 3, card: 8, panel: 12 } as const

/** The side faces are a CSS `clip-path` and `filter`, which only the web has. */
export const HAS_DEPTH = Platform.OS === 'web'

/**
 * The brightness of each side face. The light comes from the top left, so the
 * right face keeps its colour, the bottom face is the darkest, and the face
 * below the cut is midway between the two.
 */
const SHADE = { cut: 0.8, bottom: 0.6 } as const

/**
 * The three side faces of a chiselled element: the right face, the face below
 * the bottom-right cut, and the bottom face.
 *
 * Each point is in a box that is `depth` larger than the element, down and to
 * the right. `far(n)` is `n` points in from the far edge of that box.
 */
export function sideFaces(cut: number, depth: number, color: string) {
  const far = (n: number) => (n === 0 ? '100%' : `calc(100% - ${n}px)`)
  const face = (points: string[], brightness = 1): ViewStyle =>
    ({
      backgroundColor: color,
      clipPath: `polygon(${points.join(', ')})`,
      filter: brightness === 1 ? undefined : `brightness(${brightness})`,
    }) as unknown as ViewStyle

  return {
    base: face(
      [
        `${cut}px 0`,
        `${far(depth)} 0`,
        `100% ${depth}px`,
        `100% ${far(cut)}`,
        `${far(cut)} 100%`,
        `${depth}px 100%`,
        `0 ${far(depth)}`,
        `0 ${cut}px`,
      ],
      SHADE.bottom,
    ),
    cut: face(
      [
        `${far(depth)} ${far(depth + cut)}`,
        `100% ${far(cut)}`,
        `${far(cut)} 100%`,
        `${far(depth + cut)} ${far(depth)}`,
      ],
      SHADE.cut,
    ),
    right: face([
      `${far(depth)} 0`,
      `100% ${depth}px`,
      `100% ${far(cut)}`,
      `${far(depth)} ${far(depth + cut)}`,
    ]),
  }
}
