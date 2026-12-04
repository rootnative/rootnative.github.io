import { Button as BaseButton, type ButtonProps } from '@rootnative/components'
import { useTheme } from '@rootnative/core'
import { useMemo, useState } from 'react'
import { StyleSheet, type GestureResponderEvent } from 'react-native'

import { stripes, useAccent } from '../lib/accent'
import { chisel, chiselOutline, CUT } from '../lib/chisel'
import { Raised, usePressed } from './raised'

const SHAPE = chisel(CUT.button)

/**
 * The `Button` of the site: the library button with the chisel cut and two
 * side faces. A text button stays flat, and a filled button has the stripes
 * of `lib/accent.ts`. A filled button darkens under the pointer.
 *
 * `shape="square"` matters. The default shape is a pill at each theme
 * roundness, and a pill has no corner to cut.
 *
 * Each variant renders as the outlined variant of the library, with its own
 * colours. The library puts a filled or tonal container on a shadow carrier
 * of the same colour, which the site can't style. The carrier is a rectangle
 * behind the container, so it fills the two cut corners. The outlined variant
 * has no carrier and the same padding. An outlined button takes the surface
 * colour, because the side faces show through a button with no fill.
 */
export function Button({
  variant = 'filled',
  style,
  onPressIn,
  onPressOut,
  onHoverIn,
  onHoverOut,
  ...props
}: ButtonProps) {
  const { colors } = useTheme()
  const accent = useAccent()
  const { pressed, handlers } = usePressed()
  const [hovered, setHovered] = useState(false)
  const filledHover = variant === 'filled' && hovered

  const face = {
    filled: {
      containerColor: filledHover ? accent.accentHover : accent.accent,
      contentColor: accent.onAccent,
      side: accent.accentSide,
    },
    tonal: { containerColor: accent.soft, contentColor: accent.onSoft, side: accent.accentSide },
    outlined: {
      containerColor: colors.surface,
      contentColor: colors.onSurface,
      side: accent.accentSide,
    },
  }[variant as string]

  const outlined = variant === 'outlined' || variant === 'tonal'
  const outlineColor = accent.line
  const stripeColor =
    variant === 'filled' ? (hovered ? accent.accentStripeHover : accent.accentStripe) : undefined
  const shape = useMemo(
    () => [
      SHAPE,
      outlined ? chiselOutline(CUT.button, outlineColor, 1) : styles.noBorder,
      outlined ? { borderColor: outlineColor } : undefined,
      stripeColor ? stripes(stripeColor) : undefined,
      style,
    ],
    [outlined, outlineColor, stripeColor, style],
  )

  if (!face) {
    return (
      <BaseButton
        shape="square"
        variant={variant}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        onHoverIn={onHoverIn}
        onHoverOut={onHoverOut}
        {...props}
        style={[SHAPE, style]}
      />
    )
  }

  return (
    <Raised color={face.side} pressed={pressed}>
      <BaseButton
        shape="square"
        variant="outlined"
        containerColor={face.containerColor}
        contentColor={face.contentColor}
        {...props}
        onPressIn={(event: GestureResponderEvent) => {
          handlers.onPressIn()
          onPressIn?.(event)
        }}
        onPressOut={(event: GestureResponderEvent) => {
          handlers.onPressOut()
          onPressOut?.(event)
        }}
        onHoverIn={(event) => {
          setHovered(true)
          onHoverIn?.(event)
        }}
        onHoverOut={(event) => {
          setHovered(false)
          onHoverOut?.(event)
        }}
        style={shape}
      />
    </Raised>
  )
}

const styles = StyleSheet.create({
  noBorder: {
    borderWidth: 0,
  },
})
