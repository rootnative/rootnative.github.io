import { Row, Typography } from '@rootnative/components'
import { useBreakpointValue, useTheme } from '@rootnative/core'
import { Link } from 'expo-router'
import { Pressable, StyleSheet } from 'react-native'

import { MARK_ORG } from '../lib/brand-marks'
import { LINKS } from '../lib/libraries'
import { BrandMark } from './brand-mark'
import { Button } from './button'
import { LinkButton } from './link-button'
import { ThemeToggle } from './theme-toggle'

const MARK_SIZE = 32

/** The bar at the top of each page: the way home, the docs, the showcase, GitHub and the theme. */
export function SiteHeader() {
  const theme = useTheme()
  // The compact bar has no room for three buttons beside the name. The hero of
  // the home page has the docs and the showcase links too.
  const showsPageLinks = useBreakpointValue({ compact: false, medium: true })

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

      <Row align="center" gap="sm">
        {showsPageLinks ? (
          <>
            <LinkButton href={LINKS.uiDocs} variant="text">
              Docs
            </LinkButton>
            <Link href="/showcase" asChild>
              <Button variant="text">Showcase</Button>
            </Link>
          </>
        ) : null}
        <LinkButton href={LINKS.org} variant="tonal" leadingIcon="github">
          GitHub
        </LinkButton>
        <ThemeToggle />
      </Row>
    </Row>
  )
}

const styles = StyleSheet.create({
  bar: {
    borderBottomWidth: 1,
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
