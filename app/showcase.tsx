import { Column, Grid, Typography } from '@rootnative/components'
import { useBreakpointValue, useTheme } from '@rootnative/core'
import { Motion, Stagger } from '@rootnative/inertia'
import { toMetadata, type PageMeta } from '@rootnative/seo'
import { PageHead } from '@rootnative/seo/expo-router'
import { breadcrumbList } from '@rootnative/seo/schema'
import { StyleSheet } from 'react-native'

import { Rise } from '../components/rise'
import { AddYourAppCard, ShowcaseCard } from '../components/showcase-card'
import { SiteFooter } from '../components/site-footer'
import { SiteHeader } from '../components/site-header'
import { STAGGER_INTERVAL } from '../lib/motion'
import { SHOWCASE_APPS } from '../lib/showcase-apps'
import { SHARE_CARD, site } from '../lib/site'
import { firstPaint } from '../lib/first-paint'
import { appList } from '../lib/structured-data'
import { variantWidths } from '../lib/typography'

const PAGE_META = {
  title: 'Apps built with Root Native',
  description:
    'Apps for iOS, Android and the web that use the Root Native libraries for React Native and Expo. Add your app with a pull request.',
  url: '/showcase',
  ...SHARE_CARD,
} satisfies PageMeta

const JSON_LD = [
  breadcrumbList([
    { name: site.name, url: site.url },
    { name: 'Showcase', url: `${site.url}${PAGE_META.url}` },
  ]),
  appList(SHOWCASE_APPS),
]

/** See `generateMetadata` in `app/index.tsx`. */
export function generateMetadata() {
  return toMetadata(site, PAGE_META)
}

const GRID_COLUMNS = 12

/**
 * A map, not `useBreakpointValue`: `Grid` writes each width as CSS, so the
 * static HTML has the columns.
 */
const SPAN = { compact: GRID_COLUMNS, expanded: 6 } as const

const TITLE_VARIANT = { compact: 'displaySmall', medium: 'displayMedium' } as const

export default function ShowcaseScreen() {
  const theme = useTheme()
  const titleVariant = useBreakpointValue(TITLE_VARIANT)

  return (
    <>
      <PageHead {...PAGE_META} jsonLd={JSON_LD} />
      {/* A `Motion.ScrollView`, so `useInView` in each card can read the
          scroll offset of the page. */}
      <Motion.ScrollView contentContainerStyle={styles.scroll}>
        <Column gap="xl" px="lg" style={styles.page}>
          <SiteHeader />

          <Column role="main" gap="xl">
            <Column gap="md">
              <Stagger interval={STAGGER_INTERVAL}>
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
                    Built with Root Native
                  </Typography>
                </Rise>
                <Rise fade={false}>
                  <Typography
                    variant="titleLarge"
                    {...firstPaint('muted')}
                    style={[styles.lead, { color: theme.colors.onSurfaceVariant }]}
                  >
                    Apps that use the Root Native projects. The developer of each app added it with
                    a pull request.
                  </Typography>
                </Rise>
              </Stagger>
            </Column>

            <Grid columns={GRID_COLUMNS} gap="lg">
              {SHOWCASE_APPS.map((app) => (
                <Grid.Cell key={app.slug} span={SPAN}>
                  <ShowcaseCard {...app} />
                </Grid.Cell>
              ))}
              <Grid.Cell span={SPAN}>
                <AddYourAppCard />
              </Grid.Cell>
            </Grid>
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
    width: '100%',
    maxWidth: 1168,
    marginHorizontal: 'auto',
    paddingBottom: 48,
  },
  title: {
    fontWeight: '800',
    letterSpacing: -1,
  },
  titleWidths: variantWidths(TITLE_VARIANT),
  lead: {
    maxWidth: 640,
  },
})
