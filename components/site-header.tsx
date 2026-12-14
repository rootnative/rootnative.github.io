import { Box, Row, Typography } from '@rootnative/components'
import { breakpoints, useBreakpointValue, useTheme } from '@rootnative/core'
import { Link } from 'expo-router'
import { Pressable, StyleSheet } from 'react-native'

import { MARK_ORG } from '../lib/brand-marks'
import { LINKS } from '../lib/libraries'
import { BrandMark } from './brand-mark'
import { BuiltWith } from './built-with'
import { Button } from './button'
import { LinkButton } from './link-button'
import { ThemeToggle } from './theme-toggle'

const MARK_SIZE = 32

/** The bar at the top of each page: the way home, the showcase, GitHub, what the site is built with, and the theme. */
export function SiteHeader() {
  const theme = useTheme()
  // The compact bar has no room for more buttons beside the name. The seed
  // bank of the home page and the footer have the showcase link too, and the
  // footer has the link to the popup of `BuiltWith`. The compact bar has the
  // two buttons hidden, so its style can show them on a wide screen before the
  // script runs.
  const hasRoom = useBreakpointValue({ compact: false, medium: true })
  const roomy = hasRoom ? undefined : styles.hidden

  return (
    <Row
      role="banner"
      align="center"
      justify="space-between"
      gap="md"
      py="md"
      style={[styles.bar, { borderBottomColor: theme.colors.outlineVariant }]}
    >
      <Link href="/" asChild>
        <Pressable accessibilityLabel="Root Native home" style={styles.home}>
          <BrandMark uri={MARK_ORG} size={MARK_SIZE} radius={8} label="" />
          <Typography variant="titleMedium" style={styles.name}>
            Root Native
          </Typography>
        </Pressable>
      </Link>

      <Row role="navigation" aria-label="Site" align="center" gap="sm">
        <Box style={roomy}>
          <Link href="/showcase" asChild>
            <Button variant="text">Showcase</Button>
          </Link>
        </Box>
        <LinkButton href={LINKS.org} variant="tonal" leadingIcon="github">
          GitHub
        </LinkButton>
        <Box style={roomy}>
          <BuiltWith variant="icon" />
        </Box>
        <ThemeToggle />
      </Row>
    </Row>
  )
}

const styles = StyleSheet.create({
  bar: {
    borderBottomWidth: 1,
  },
  hidden: {
    display: 'none',
    unstable_minWidth: { [breakpoints.medium]: { display: 'flex' } },
  },
  home: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  name: {
    fontWeight: '800',
  },
})
