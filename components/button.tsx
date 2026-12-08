import { Button as BaseButton, type ButtonProps } from '@rootnative/components'
import { useState } from 'react'
import { StyleSheet } from 'react-native'

import { useAccent } from '../lib/accent'

/**
 * The `Button` of the site: flat and square. A filled button is solid ink with
 * a paper label, and it darkens under the pointer. An outlined button has an
 * ink border, and a tonal button is a quiet tint. A text button is the
 * library's own.
 *
 * Each of the three renders as the outlined variant of the library with its
 * own colours, so all three have the same border box and line up in a row.
 */
export function Button({
  variant = 'filled',
  style,
  onHoverIn,
  onHoverOut,
  ...props
}: ButtonProps) {
  const accent = useAccent()
  const [hovered, setHovered] = useState(false)

  const face = {
    filled: {
      container: hovered ? accent.accentHover : accent.accent,
      content: accent.onAccent,
      border: hovered ? accent.accentHover : accent.accent,
    },
    tonal: { container: accent.soft, content: accent.onSoft, border: accent.soft },
    outlined: {
      container: hovered ? accent.soft : 'transparent',
      content: accent.line,
      border: accent.line,
    },
  }[variant as string]

  if (!face) {
    return (
      <BaseButton
        shape="square"
        variant={variant}
        onHoverIn={onHoverIn}
        onHoverOut={onHoverOut}
        {...props}
        style={style}
      />
    )
  }

  return (
    <BaseButton
      shape="square"
      variant="outlined"
      containerColor={face.container}
      contentColor={face.content}
      {...props}
      onHoverIn={(event) => {
        setHovered(true)
        onHoverIn?.(event)
      }}
      onHoverOut={(event) => {
        setHovered(false)
        onHoverOut?.(event)
      }}
      style={[styles.border, { borderColor: face.border }, style]}
    />
  )
}

const styles = StyleSheet.create({
  border: {
    borderWidth: 2,
  },
})
