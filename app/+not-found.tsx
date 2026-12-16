import { Box, Column, Row, Typography } from '@rootnative/components'
import { useBreakpointValue, useTheme } from '@rootnative/core'
import { Motion, Stagger } from '@rootnative/inertia'
import { PageHead } from '@rootnative/seo/expo-router'
import { Link } from 'expo-router'
import { StyleSheet } from 'react-native'

import { Button } from '../components/button'
import { Rise } from '../components/rise'
import { SiteFooter } from '../components/site-footer'
import { SiteHeader } from '../components/site-header'
import { STAGGER_INTERVAL } from '../lib/motion'
import { MONO_FONT, variantWidths } from '../lib/typography'
import { firstPaint } from '../lib/first-paint'

const TITLE_VARIANT = {
  compact: 'displaySmall',
  medium: 'displayMedium',
  expanded: 'displayLarge',
} as const

export default function NotFoundScreen() {
  const theme = useTheme()
  const titleVariant = useBreakpointValue(TITLE_VARIANT)

  return (
    <>
      {/* GitHub Pages serves this page as `404.html` at every unknown path, so
          it has no canonical URL. No `url` means no canonical link and no share
          card. The Expo SDK 58 export writes no head for this route, so
          scripts/write-not-found-head.mjs writes the same head after the export. Change
          both together. */}
      <PageHead title="Page not found — Root Native" noindex />
      {/* A `Motion.ScrollView`, so `useInView` in the footer can read the
          scroll offset of the page. */}
      <Motion.ScrollView
        style={{ backgroundColor: theme.colors.background }}
        contentContainerStyle={styles.scroll}
      >
        <Column gap="xl" px="lg" style={styles.page}>
          <SiteHeader />

          <Column gap="lg" justify="center" style={styles.message}>
            <Stagger interval={STAGGER_INTERVAL}>
              <Rise>
                <Row align="center" gap="sm">
                  <Box style={[styles.rule, { backgroundColor: theme.colors.primary }]} />
                  <Typography
                    variant="labelLarge"
                    style={[styles.code, { color: theme.colors.primary }]}
                  >
                    404
                  </Typography>
                </Row>
              </Rise>
              <Rise fade={false}>
                <Typography
                  level={1}
                  variant={titleVariant}
                  {...firstPaint('text')}
                  style={[
                    styles.title,
                    titleVariant === TITLE_VARIANT.compact && styles.titleWidths,
                  ]}
                >
                  Page not found
                </Typography>
              </Rise>
              <Rise fade={false}>
                <Typography
                  variant="titleLarge"
                  {...firstPaint('muted')}
                  style={[styles.lead, { color: theme.colors.onSurfaceVariant }]}
                >
                  This address has no page. The projects and their docs start from the home page.
                </Typography>
              </Rise>
              <Rise>
                <Row gap="md" wrap>
                  <Link href="/" replace asChild>
                    <Button variant="filled" size="medium" leadingIcon="arrow-left">
                      Back to Root Native
                    </Button>
                  </Link>
                  <Link href="/showcase" replace asChild>
                    <Button variant="outlined" size="medium" leadingIcon="apps">
                      Apps built with it
                    </Button>
                  </Link>
                </Row>
              </Rise>
            </Stagger>
          </Column>
        </Column>
        <SiteFooter />
      </Motion.ScrollView>
    </>
  )
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 1,
  },
  page: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 1168,
    marginHorizontal: 'auto',
    paddingBottom: 48,
  },
  // The message takes the spare height, so the footer stays at the end of a
  // tall window.
  message: {
    flexGrow: 1,
    paddingVertical: 64,
  },
  rule: {
    width: 40,
    height: 2,
  },
  code: {
    fontFamily: MONO_FONT,
    fontWeight: '700',
    letterSpacing: 2,
  },
  title: {
    fontWeight: '800',
    letterSpacing: -1.5,
  },
  titleWidths: variantWidths(TITLE_VARIANT),
  lead: {
    maxWidth: 560,
  },
})
