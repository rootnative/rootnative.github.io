import { Box, Card } from '@rootnative/components'
import { useTheme } from '@rootnative/core'
import type { ReactNode } from 'react'
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native'

import { useAccent } from '../lib/accent'

interface FlatCardProps {
  children: ReactNode
  /** The colour of the border. The default is `outlineVariant`. */
  borderColor?: string
  /** Where the card sits in its parent, for example `flex: 1`. */
  style?: StyleProp<ViewStyle>
}

/**
 * A card on the page: flat and square, with a 1 pt border and a short green
 * rule at the top, as the cards in the soil of the home page have.
 */
export function FlatCard({ children, borderColor, style }: FlatCardProps) {
  const theme = useTheme()
  const accent = useAccent()

  return (
    <Card
      variant="outlined"
      style={[styles.card, { borderColor: borderColor ?? theme.colors.outlineVariant }, style]}
    >
      {children}
      {/* After the children, so it stays on top of a screenshot band. */}
      <Box style={[styles.rule, { backgroundColor: accent.text }]} />
    </Card>
  )
}

const styles = StyleSheet.create({
  card: {
    flexGrow: 1,
    overflow: 'hidden',
  },
  rule: {
    position: 'absolute',
    top: 0,
    left: 24,
    width: 52,
    height: 3,
  },
})
