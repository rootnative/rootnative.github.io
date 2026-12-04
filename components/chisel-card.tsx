import { Card } from '@rootnative/components'
import { useTheme } from '@rootnative/core'
import { Motion } from '@rootnative/inertia'
import type { ComponentProps, ReactNode } from 'react'
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native'

import { useAccent } from '../lib/accent'
import { chisel, CUT, innerCut } from '../lib/chisel'
import { DEPTH } from '../lib/depth'
import { DepthLayer } from './depth-layer'

const BORDER_WIDTH = 1

const FRAME_SHAPE = chisel(CUT.card)
const SURFACE_SHAPE = chisel(innerCut(CUT.card, BORDER_WIDTH))

type AnimatedStyle = ComponentProps<typeof Motion.View>['style']

interface ChiselCardProps {
  children: ReactNode
  /** The colour of the border. The default is `outlineVariant`. The side faces take `accentSide`. */
  borderColor?: string
  /** Where the card sits in its parent, for example `flex: 1`. */
  style?: StyleProp<ViewStyle>
  /**
   * A style for the frame. An animated `backgroundColor` in it animates the
   * border, because the border is the part of the frame that the card
   * doesn't cover.
   */
  frameStyle?: AnimatedStyle
  /**
   * An animated `opacity` for a second set of side faces in the primary
   * colour. A card with a hover state passes its hover progress here.
   */
  activeSidesStyle?: AnimatedStyle
}

/**
 * A card with the chisel cut, a border that follows the cut, and two side
 * faces.
 *
 * A CSS border can't follow a `clip-path`, so the border is a frame: a view in
 * the border colour, with the card inset by the border width and cut a little
 * less.
 */
export function ChiselCard({
  children,
  borderColor,
  style,
  frameStyle,
  activeSidesStyle,
}: ChiselCardProps) {
  const theme = useTheme()
  const { accentSide } = useAccent()
  const color = borderColor ?? theme.colors.outlineVariant

  return (
    <View style={style}>
      <DepthLayer cut={CUT.card} depth={DEPTH.card} color={accentSide} />
      {activeSidesStyle ? (
        <DepthLayer
          cut={CUT.card}
          depth={DEPTH.card}
          color={theme.colors.primary}
          style={activeSidesStyle}
        />
      ) : null}
      <Motion.View style={[styles.frame, FRAME_SHAPE, { backgroundColor: color }, frameStyle]}>
        <Card variant="outlined" style={[styles.surface, SURFACE_SHAPE]}>
          {children}
        </Card>
      </Motion.View>
    </View>
  )
}

const styles = StyleSheet.create({
  frame: {
    flexGrow: 1,
    padding: BORDER_WIDTH,
  },
  surface: {
    flexGrow: 1,
    borderWidth: 0,
    overflow: 'hidden',
  },
})
