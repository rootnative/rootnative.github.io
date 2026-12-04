import { Box, Column, Grid, Row, Typography } from '@rootnative/components'
import { useBreakpointValue, useTheme } from '@rootnative/core'
import { Motion, Stagger, useScroll } from '@rootnative/inertia'
import { toMetadata, type PageMeta } from '@rootnative/seo'
import { PageHead } from '@rootnative/seo/expo-router'
import { organization, webSite } from '@rootnative/seo/schema'
import { Link } from 'expo-router'
import { StyleSheet, Text } from 'react-native'

import { Button } from '../components/button'
import { HeroSlider } from '../components/hero-slider'
import { LibraryCard } from '../components/library-card'
import { LinkButton } from '../components/link-button'
import { Rise } from '../components/rise'
import { ScrollAway } from '../components/scroll-away'
import { SectionHeading } from '../components/section-heading'
import { ShowcaseSection } from '../components/showcase-section'
import { SiteFooter } from '../components/site-footer'
import { SiteHeader } from '../components/site-header'
import { GROUPS, LIBRARIES, LINKS } from '../lib/libraries'
import { STAGGER_INTERVAL } from '../lib/motion'
import { MAINTAINER, PAGE_DESCRIPTION, PAGE_TITLE, SHARE_CARD, site } from '../lib/site'
import { useScrollAway } from '../lib/use-scroll-away'

const JSON_LD = [
  {
    ...organization({
      name: site.name,
      url: site.url,
      logo: SHARE_CARD.image,
      sameAs: [LINKS.org],
    }),
    // `organization()` takes no founder, and `JsonLd` takes extra keys.
    founder: { '@type': 'Person', ...MAINTAINER },
  },
  webSite({ name: site.name, url: site.url }),
]

const PAGE_META = {
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  url: '/',
  ...SHARE_CARD,
} satisfies PageMeta

/**
 * From Expo SDK 58 the static export writes the head from this export, not
 * from `PageHead`. `PageHead` still writes the JSON-LD, which `Metadata` has no
 * field for, and the head after a client navigation.
 */
export function generateMetadata() {
  return toMetadata(site, PAGE_META)
}

const GRID_COLUMNS = 12

/**
 * How far each hero layer drifts up as the page scrolls past it, in points.
 *
 * The four differ on purpose. A layer that drifts further leaves sooner, so
 * the block separates as it goes instead of sliding away as one slab — that
 * separation is the depth cue.
 *
 * The buttons take no drift at all. They are the hero's only interactive row,
 * and a faded-but-still-clickable button is a worse trade than a row that
 * simply scrolls.
 */
const HERO_DRIFT = { eyebrow: 72, title: 48, tagline: 32, slider: 24 }

/** What the slider shrinks to as it leaves. */
const HERO_SLIDER_SCALE = 0.94

export default function HomeScreen() {
  const theme = useTheme()
  // Rule 2 of the static-export rules: each value starts at its `compact`
  // entry, so the compact layout is the first paint.
  const titleVariant = useBreakpointValue({
    compact: 'displaySmall',
    medium: 'displayMedium',
    expanded: 'displayLarge',
  } as const)
  const heroSpan = useBreakpointValue({ compact: 12, expanded: 7 })
  const sliderSpan = useBreakpointValue({ compact: 12, expanded: 5 })
  // Three core cards in a row. The other four go two to a row: a narrower
  // cell wraps the name, the pills and the buttons.
  const coreSpan = useBreakpointValue({ compact: 12, expanded: 4 })
  const moreSpan = useBreakpointValue({ compact: 12, medium: 6 })
  const sectionGap = useBreakpointValue({ compact: 56, expanded: 96 })

  // The hero leaves at its own rate rather than riding the scroll, so it needs
  // the scroll position itself. Every block below it answers a yes-or-no —
  // "am I on screen?" — which each one reads for itself through `useInView`.
  // `useScroll` and `useInView` drive the same `Motion.ScrollView`: the hook
  // reads the container's offset off its ref, so the `onScroll` prop stays
  // free for this one.
  const { scrollY, onScroll } = useScroll()
  const { onLayout: onHeroLayout, progress: heroProgress } = useScrollAway(scrollY)

  return (
    <>
      <PageHead {...PAGE_META} jsonLd={JSON_LD} />
      <Motion.ScrollView
        style={{ backgroundColor: theme.colors.background }}
        contentContainerStyle={styles.scroll}
        onScroll={onScroll}
        scrollEventThrottle={16}
      >
        <Column px="lg" style={[styles.page, { gap: sectionGap }]}>
          <Column gap="xl">
            <SiteHeader />

            <Grid columns={GRID_COLUMNS} gap="xl" style={styles.hero} onLayout={onHeroLayout}>
              {/* The hero is the one block that cascades on load, because it is
                  the one block a visitor already sees. Everything below it
                  waits for the scroll that brings it into view. */}
              <Grid.Cell span={heroSpan}>
                <Column gap="lg" justify="center" flex={1}>
                  <Stagger interval={STAGGER_INTERVAL}>
                    <Rise>
                      <ScrollAway progress={heroProgress} drift={HERO_DRIFT.eyebrow}>
                        <Row align="center" gap="sm">
                          <Box style={[styles.rule, { backgroundColor: theme.colors.primary }]} />
                          <Typography
                            variant="labelMedium"
                            style={[styles.eyebrow, { color: theme.colors.primary }]}
                          >
                            OPEN SOURCE · MIT · TYPESCRIPT
                          </Typography>
                        </Row>
                      </ScrollAway>
                    </Rise>

                    {/* `fade={false}`: the largest text of the first viewport
                        stays visible from the first paint. */}
                    <Rise fade={false}>
                      <ScrollAway progress={heroProgress} drift={HERO_DRIFT.title}>
                        <Typography level={1} variant={titleVariant} style={styles.title}>
                          <Text style={{ color: theme.colors.onBackground }}>Strong </Text>
                          <Text style={{ color: theme.colors.primary }}>roots</Text>
                          <Text style={{ color: theme.colors.onBackground }}>
                            {' '}
                            for your React Native app.
                          </Text>
                        </Typography>
                      </ScrollAway>
                    </Rise>

                    <Rise fade={false}>
                      <ScrollAway progress={heroProgress} drift={HERO_DRIFT.tagline}>
                        <Typography
                          variant="titleLarge"
                          style={[styles.tagline, { color: theme.colors.onSurfaceVariant }]}
                        >
                          Root Native builds the open-source layers of a React Native and Expo app:
                          a web runtime, UI components, and animation. Adopt one at a time.
                        </Typography>
                      </ScrollAway>
                    </Rise>

                    <Rise>
                      <Row gap="md" wrap>
                        <LinkButton
                          href={LINKS.uiDocs}
                          variant="filled"
                          size="medium"
                          trailingIcon="arrow-right"
                        >
                          Read the ui docs
                        </LinkButton>
                        {/* The showcase is also below the projects, but this
                            row is in the first viewport. */}
                        <Link href="/showcase" asChild>
                          <Button variant="outlined" size="medium" leadingIcon="apps">
                            Apps built with it
                          </Button>
                        </Link>
                      </Row>
                    </Rise>
                  </Stagger>
                </Column>
              </Grid.Cell>

              <Grid.Cell span={sliderSpan}>
                <ScrollAway
                  progress={heroProgress}
                  drift={HERO_DRIFT.slider}
                  scaleTo={HERO_SLIDER_SCALE}
                >
                  <HeroSlider />
                </ScrollAway>
              </Grid.Cell>
            </Grid>
          </Column>

          {GROUPS.map(({ group, title, description }, index) => (
            <Column key={group} gap="xl">
              <SectionHeading index={index + 1} title={title} description={description} />
              <Grid columns={GRID_COLUMNS} gap="lg">
                {LIBRARIES.filter((library) => library.group === group).map((library) => (
                  <Grid.Cell key={library.name} span={group === 'core' ? coreSpan : moreSpan}>
                    <LibraryCard {...library} />
                  </Grid.Cell>
                ))}
              </Grid>
            </Column>
          ))}

          <Column gap="xl">
            <SectionHeading
              index={GROUPS.length + 1}
              title="Built with Root Native"
              description="Apps that use these projects. Add your app with a pull request."
            />
            <ShowcaseSection />
          </Column>

          <SiteFooter />
        </Column>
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
  hero: {
    paddingTop: 32,
  },
  rule: {
    width: 40,
    height: 2,
  },
  eyebrow: {
    letterSpacing: 2.5,
    fontWeight: '700',
  },
  title: {
    fontWeight: '800',
    letterSpacing: -1.5,
  },
  tagline: {
    maxWidth: 560,
  },
})
