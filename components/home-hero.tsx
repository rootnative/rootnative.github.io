import { Box, Column, Grid, Row, Typography } from '@rootnative/components'
import { useBreakpointValue, useTheme } from '@rootnative/core'
import { StyleSheet, Text } from 'react-native'

import { useAccent } from '../lib/accent'
import { firstPaint } from '../lib/first-paint'
import { LINKS } from '../lib/libraries'
import { BuiltWith } from './built-with'
import { Button } from './button'
import { LinkButton } from './link-button'
import { RootNetwork, type NetworkLayout } from './root-network'
import { SeasonGround, SeasonSky } from './season'
import { SiteHeader } from './site-header'
import { Sky } from './sky'
import { Grass, PageWidth, SoilBand } from './soil'
import { SOIL_LIFE, SoilLife } from './soil-life'
import { Wordmark, type WordmarkSize } from './wordmark'

const GRID_COLUMNS = 12

/** The ants walk just below the grass. The soil of the hero has no burrow at its bottom. */
const ROOTS_LANES = { top: 16, bottom: 0, bend: 3 }

interface HomeHeroProps {
  /** Scrolls to the layers below the hero. */
  onDigIn: () => void
  /** Reports where the ground line is, in points from the top of the page. */
  onGroundLayout?: (y: number) => void
}

/**
 * The top of the home page: the tagline, the wordmark on the ground, and the
 * projects as roots in the soil under it.
 *
 * Rule 2 of the static-export rules: each breakpoint value starts at its
 * `compact` entry, so the phone layout is the first paint.
 */
export function HomeHero({ onDigIn, onGroundLayout }: HomeHeroProps) {
  const theme = useTheme()
  const accent = useAccent()
  const titleVariant = useBreakpointValue({
    compact: 'displaySmall',
    medium: 'displayMedium',
    expanded: 'displayMedium',
  } as const)
  const twoColumns = useBreakpointValue({ compact: false, expanded: true })
  const wordmark = useBreakpointValue<WordmarkSize>({ compact: 'small', medium: 'large' })
  const network = useBreakpointValue<NetworkLayout>({ compact: 'tall', expanded: 'wide' })
  // On a phone the browser bars leave about 650 points, and the wordmark must be on that first
  // screen. So the text block is tighter there.
  const phone = wordmark === 'small'
  // A medium button is 56 points tall, too large beside the 14-point text of a phone.
  const buttonSize = phone ? 'small' : 'medium'

  return (
    <>
      <Box>
        <SeasonSky />
        <PageWidth gap={phone ? 'lg' : 'xl'}>
          <SiteHeader />
          <Column gap={phone ? 'md' : 'lg'} style={phone ? undefined : styles.top}>
            <Row align="center" gap="sm">
              <Box style={[styles.rule, { backgroundColor: accent.text }]} />
              <Typography
                variant="labelMedium"
                {...firstPaint('accent')}
                style={[styles.eyebrow, { color: accent.text }]}
              >
                OPEN-SOURCE PACKAGES · REACT NATIVE & EXPO
              </Typography>
            </Row>
            <Grid columns={GRID_COLUMNS} gap={phone ? 'md' : 'xl'}>
              <Grid.Cell span={twoColumns ? 7 : 12}>
                <Typography level={1} variant={titleVariant} style={styles.title}>
                  <Text {...firstPaint('ink')} style={{ color: theme.colors.onBackground }}>
                    Strong roots for
                  </Text>
                  {twoColumns ? '\n' : ' '}
                  <Text {...firstPaint('accent')} style={{ color: accent.text }}>
                    React Native
                  </Text>
                  <Text {...firstPaint('ink')} style={{ color: theme.colors.onBackground }}>
                    {' '}
                    and{' '}
                  </Text>
                  <Text {...firstPaint('accent')} style={{ color: accent.text }}>
                    Expo
                  </Text>
                  <Text {...firstPaint('ink')} style={{ color: theme.colors.onBackground }}>
                    {' '}
                    apps.
                  </Text>
                </Typography>
              </Grid.Cell>
              <Grid.Cell span={twoColumns ? 5 : 12}>
                <Column gap={phone ? 'md' : 'lg'}>
                  {/* Just above the description, where a visitor reads first. The
                      row keeps the button as wide as its text. */}
                  <Row>
                    <BuiltWith variant="button" size={buttonSize} />
                  </Row>
                  <Typography
                    variant="titleMedium"
                    {...firstPaint('muted')}
                    style={[
                      styles.lede,
                      phone && styles.ledePhone,
                      { color: theme.colors.onSurfaceVariant },
                    ]}
                  >
                    Root Native builds open-source packages for React Native and Expo. A healthy app
                    starts below the surface: this page names each root, says what it feeds, and
                    shows you how to plant it.
                  </Typography>
                  <Row gap="md" wrap>
                    <Button
                      variant="filled"
                      size={buttonSize}
                      trailingIcon="arrow-down"
                      onPress={onDigIn}
                    >
                      Dig in
                    </Button>
                    <LinkButton
                      href={LINKS.org}
                      variant="outlined"
                      size={buttonSize}
                      leadingIcon="github"
                    >
                      GitHub
                    </LinkButton>
                  </Row>
                </Column>
              </Grid.Cell>
            </Grid>
          </Column>
          <Box>
            <Sky size={wordmark} />
            <Wordmark size={wordmark} />
          </Box>
        </PageWidth>
      </Box>
      <Box onLayout={({ nativeEvent }) => onGroundLayout?.(nativeEvent.layout.y)}>
        <Grass />
        <SeasonGround />
      </Box>
      <SoilBand>
        <SoilLife creatures={SOIL_LIFE.roots} lanes={ROOTS_LANES} />
        <PageWidth>
          <RootNetwork layout={network} wordmark={wordmark} />
        </PageWidth>
      </SoilBand>
    </>
  )
}

const styles = StyleSheet.create({
  top: {
    paddingTop: 24,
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
  lede: {
    fontWeight: '400',
    lineHeight: 28,
  },
  ledePhone: {
    fontSize: 14,
    lineHeight: 21,
  },
})
