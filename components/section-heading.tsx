import { Box, Column, Row, Typography } from '@rootnative/components'
import { useTheme } from '@rootnative/core'
import { StyleSheet } from 'react-native'

import { MONO_FONT } from '../lib/typography'
import { Reveal } from './reveal'

interface SectionHeadingProps {
  /** The place of the section on the page, from 1. */
  index: number
  title: string
  description: string
}

/** The heading of a section of the home page: its number, its title and one sentence. */
export function SectionHeading({ index, title, description }: SectionHeadingProps) {
  const theme = useTheme()

  return (
    <Reveal>
      <Column gap="sm">
        <Row align="center" gap="sm">
          <Typography variant="labelLarge" style={[styles.index, { color: theme.colors.primary }]}>
            {String(index).padStart(2, '0')}
          </Typography>
          <Box style={[styles.rule, { backgroundColor: theme.colors.primary }]} />
        </Row>
        <Typography level={2} variant="headlineLarge" style={styles.title}>
          {title}
        </Typography>
        <Typography
          variant="bodyLarge"
          style={[styles.description, { color: theme.colors.onSurfaceVariant }]}
        >
          {description}
        </Typography>
      </Column>
    </Reveal>
  )
}

const styles = StyleSheet.create({
  index: {
    fontFamily: MONO_FONT,
    fontWeight: '700',
  },
  rule: {
    width: 40,
    height: 2,
  },
  title: {
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  description: {
    maxWidth: 560,
  },
})
