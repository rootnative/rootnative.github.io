import { Motion } from '@rootnative/inertia'
import { useMemo, type ComponentProps } from 'react'
import { StyleSheet, View } from 'react-native'

import { chisel } from '../lib/chisel'
import { extrusion, HAS_DEPTH } from '../lib/depth'

interface DepthLayerProps {
  /** The chisel cut of the element in front, so the two have one outline. */
  cut: number
  depth: number
  color: string
  /** An animated `opacity` cross-fades two layers of different colours. */
  style?: ComponentProps<typeof Motion.View>['style']
}

/**
 * The side faces of a raised element: a copy of its shape behind it, swept
 * down and to the right. Put it before the element, in a parent that has the
 * size of the element.
 */
export function DepthLayer({ cut, depth, color, style }: DepthLayerProps) {
  const sides = useMemo(() => extrusion(depth, color), [depth, color])
  const shape = useMemo(() => [StyleSheet.absoluteFill, chisel(cut)], [cut])

  if (!HAS_DEPTH) {
    return null
  }
  return (
    <Motion.View style={[StyleSheet.absoluteFill, styles.layer, sides, style]}>
      <View style={[shape, { backgroundColor: color }]} />
    </Motion.View>
  )
}

const styles = StyleSheet.create({
  layer: {
    pointerEvents: 'none',
  },
})
