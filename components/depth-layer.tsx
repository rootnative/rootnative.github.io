import { Motion } from '@rootnative/inertia'
import { useMemo, type ComponentProps } from 'react'
import { StyleSheet, View, type ViewStyle } from 'react-native'

import { HAS_DEPTH, sideFaces } from '../lib/depth'

interface DepthLayerProps {
  /** The chisel cut of the element in front, so the two have one outline. */
  cut: number
  depth: number
  color: string
  /** An animated `opacity` cross-fades two layers of different colours. */
  style?: ComponentProps<typeof Motion.View>['style']
}

/**
 * The side faces of a raised element, lit from the top left: the right face
 * has `color`, and the faces below it are darker. Put it before the element,
 * in a parent that has the size of the element.
 */
export function DepthLayer({ cut, depth, color, style }: DepthLayerProps) {
  const faces = useMemo(() => sideFaces(cut, depth, color), [cut, depth, color])

  if (!HAS_DEPTH) {
    return null
  }
  return (
    <Motion.View style={[styles.layer, { right: -depth, bottom: -depth }, style]}>
      {/* The base has the colour of the bottom face and fills the full
          outline, so no gap shows on the edge between two faces. */}
      <View style={[StyleSheet.absoluteFill, faces.base]} />
      <View style={[StyleSheet.absoluteFill, faces.cut]} />
      <View style={[StyleSheet.absoluteFill, faces.right]} />
    </Motion.View>
  )
}

const styles = StyleSheet.create({
  layer: {
    position: 'absolute',
    top: 0,
    left: 0,
    pointerEvents: 'none',
  } as ViewStyle,
})
