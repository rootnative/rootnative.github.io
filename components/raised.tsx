import { Motion } from '@rootnative/inertia'
import { useMemo, useState, type ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'

import { CUT } from '../lib/chisel'
import { DEPTH, HAS_DEPTH } from '../lib/depth'
import { DepthLayer } from './depth-layer'

/** The press state of a raised control, and the two handlers that set it. */
export function usePressed() {
  const [pressed, setPressed] = useState(false)
  const handlers = useMemo(
    () => ({ onPressIn: () => setPressed(true), onPressOut: () => setPressed(false) }),
    [],
  )
  return { pressed, handlers }
}

interface RaisedProps {
  /** The colour of the side faces. */
  color: string
  pressed: boolean
  children: ReactNode
}

/**
 * A control with two side faces. A press moves the control onto its base, so
 * the sides go out of view, as a key does.
 *
 * The parent must not stretch this view: the side faces take its size.
 */
export function Raised({ color, pressed, children }: RaisedProps) {
  const travel = pressed ? DEPTH.button : 0

  return (
    <View style={HAS_DEPTH ? styles.room : undefined}>
      {/* The sides start behind the control at rest. A pressed control moves
          away from that place, so the sides fade, or their start shows at the
          top and the left. */}
      <Motion.View
        animate={{ opacity: pressed ? 0 : 1 }}
        transition="press"
        style={[StyleSheet.absoluteFill, styles.sides]}
      >
        <DepthLayer cut={CUT.button} depth={DEPTH.button} color={color} />
      </Motion.View>
      <Motion.View animate={{ translateX: travel, translateY: travel }} transition="press">
        {children}
      </Motion.View>
    </View>
  )
}

const styles = StyleSheet.create({
  /**
   * The side faces are outside the box of the control. The margin keeps a
   * neighbour off them, so the gap between two controls stays in view.
   */
  room: {
    marginRight: DEPTH.button,
    marginBottom: DEPTH.button,
  },
  sides: {
    pointerEvents: 'none',
  },
})
