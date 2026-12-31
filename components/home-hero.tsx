import { Box, Column, Grid, Row, Typography } from '@rootnative/components'
import { breakpoints, useBreakpointValue, useTheme } from '@rootnative/core'
import { StyleSheet, Text, type TextStyle } from 'react-native'

import { useAccent } from '../lib/accent'
import { firstPaint } from '../lib/first-paint'
import { LINKS } from '../lib/libraries'
import { lightTheme } from '../lib/theme'
import { BuiltWith } from './built-with'
import { Button } from './button'
import { LinkButton } from './link-button'
import { NewYear } from './new-year'
import { RootNetwork, type NetworkLayout } from './root-network'
import { SeasonGround } from './season'
import { Sky } from './sky'
import { Grass, PageWidth, SoilBand } from './soil'
import { SOIL_LIFE, SoilLife } from './soil-life'
import { Wordmark, WORDMARK_SIZE, type WordmarkSize } from './wordmark'

const GRID_COLUMNS = 12

/**
 * The columns of the title and of the text beside it: the full row on a phone
 * and a tablet, two columns from `expanded` up. `Grid` writes the width of
 * each breakpoint as CSS, so the static HTML has the columns of each width.
 */
const SPAN = {
  title: { compact: GRID_COLUMNS, expanded: 7 },
  aside: { compact: GRID_COLUMNS, expanded: 5 },
} as const

const TITLE_VARIANT = {
  compact: 'displaySmall',
  medium: 'displayMedium',
  expanded: 'displayMedium',
} as const

/**
 * The gaps of the page, of the text stacks and of the grid. On a phone the
 * browser bars leave about 650 points, and the wordmark must be on that first
 * screen. So the text block is tighter there.
 */
const SPACE = {
  phone: { page: 'lg', stack: 'md', grid: 'md' },
  roomy: { page: 'xl', stack: 'lg', grid: 'xl' },
} as const

/** The space above the text block from `medium` up. */
const TOP_PADDING = 24

/** The lede is `titleMedium` with more room between its lines, and smaller on a phone. */
const LEDE = { lineHeight: 28, phone: { fontSize: 14, lineHeight: 21 } }

/**
 * The medium `Button` of `@rootnative/components` in the site button: 56
 * points tall, a 24-point icon and the `titleMedium` label. The library
 * exports no size tokens, so these are copies. Check them after an update of
 * the library.
 */
const MEDIUM_BUTTON = { height: 56, paddingVertical: 15, icon: 24 }

/** The ants walk just below the grass. The soil of the hero has no burrow at its bottom. */
const ROOTS_LANES = { top: 16, bottom: 0, bend: 3 }

interface HomeHeroProps {
  /** Scrolls to the root network, at the ground line. */
  onDigIn: () => void
  /** Reports where the ground line is, in points from the top of the parent. */
  onGroundLayout?: (y: number) => void
  /** The taproot is at the bottom of the hero. */
  onTaprootGrown?: () => void
  /** A press on a project of the root network. */
  onOpenProject: (name: string) => void
}

/**
 * The top of the home page, below the header: the tagline, the wordmark on the
 * ground, and the projects as roots in the soil under it.
 *
 * Rule 2 of the static-export rules: each breakpoint value starts at its
 * `compact` entry, so the static HTML has the phone layout. The `wide`
 * styles and `heroPrepaintCss` give it the layout of a wider screen until the
 * script runs.
 */
export function HomeHero({
  onDigIn,
  onGroundLayout,
  onTaprootGrown,
  onOpenProject,
}: HomeHeroProps) {
  const theme = useTheme()
  const accent = useAccent()
  const titleVariant = useBreakpointValue(TITLE_VARIANT)
  const twoColumns = useBreakpointValue({ compact: false, expanded: true })
  const wordmark = useBreakpointValue<WordmarkSize>(WORDMARK_SIZE)
  const network = useBreakpointValue<NetworkLayout>({ compact: 'tall', expanded: 'wide' })
  const phone = wordmark === 'small'
  const space = SPACE[phone ? 'phone' : 'roomy']
  // A medium button is 56 points tall, too large beside the 14-point text of a phone.
  const buttonSize = phone ? 'small' : 'medium'

  return (
    <>
      <Box>
        <PageWidth gap={space.page} style={phone ? styles.widePage : styles.page}>
          <Column gap={space.stack} style={phone ? styles.wideIntro : styles.top}>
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
            <Grid columns={GRID_COLUMNS} gap={space.grid} style={phone && styles.wideGrid}>
              <Grid.Cell span={SPAN.title} style={phone && styles.wideCell}>
                <Typography
                  level={1}
                  variant={titleVariant}
                  style={[styles.title, phone && styles.wideTitle]}
                  dataSet={phone ? PREPAINT.title : undefined}
                >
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
              <Grid.Cell span={SPAN.aside} style={phone && styles.wideCell}>
                <Column
                  gap={space.stack}
                  style={phone && styles.wideAside}
                  dataSet={phone ? PREPAINT.aside : undefined}
                >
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
            <NewYear size={wordmark} />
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
          <RootNetwork
            layout={network}
            wordmark={wordmark}
            onTaprootGrown={onTaprootGrown}
            onOpenProject={onOpenProject}
          />
        </PageWidth>
      </SoilBand>
    </>
  )
}

const { spacing, typography } = lightTheme
const { medium: MEDIUM, expanded: EXPANDED } = breakpoints
const HALF_GAP = spacing[SPACE.roomy.grid] / 2
const TITLE_FONT = typography[TITLE_VARIANT.medium]

// The phone render is the static HTML at each width. Each `wide` style gives
// it the values that `HomeHero` renders for a wider screen, as CSS, until the
// script renders that layout. Change the two together.
const fromMedium = (style: TextStyle) => ({ unstable_minWidth: { [MEDIUM]: style } })

const styles = StyleSheet.create({
  // The space below the header is one more gap of the page.
  page: {
    paddingTop: spacing[SPACE.roomy.page],
  },
  top: {
    paddingTop: TOP_PADDING,
  },
  rule: {
    width: 40,
    height: 2,
  },
  eyebrow: {
    letterSpacing: 2.5,
    fontWeight: '700',
    // A text in a row doesn't shrink on native, nor on the web from @rootnative/web 0.3.0:
    // without this, the label keeps the full row width beside the rule and goes past the edge.
    flexShrink: 1,
  },
  title: {
    fontWeight: '800',
    letterSpacing: -1.5,
  },
  lede: {
    fontWeight: '400',
    lineHeight: LEDE.lineHeight,
  },
  ledePhone: {
    ...LEDE.phone,
    ...fromMedium({ fontSize: typography.titleMedium.fontSize, lineHeight: LEDE.lineHeight }),
  },
  widePage: {
    paddingTop: spacing[SPACE.phone.page],
    ...fromMedium({ gap: spacing[SPACE.roomy.page], paddingTop: spacing[SPACE.roomy.page] }),
  },
  wideIntro: fromMedium({ gap: spacing[SPACE.roomy.stack], paddingTop: TOP_PADDING }),
  wideGrid: fromMedium({
    rowGap: spacing[SPACE.roomy.grid],
    marginStart: -HALF_GAP,
    marginEnd: -HALF_GAP,
  }),
  // The gap of the grid is one value for each render, so the half gap of a
  // cell needs its own style. The width of a cell comes from `SPAN`.
  wideCell: fromMedium({ paddingStart: HALF_GAP, paddingEnd: HALF_GAP }),
  wideTitle: fromMedium({ fontSize: TITLE_FONT.fontSize, lineHeight: TITLE_FONT.lineHeight }),
  wideAside: fromMedium({ gap: spacing[SPACE.roomy.stack] }),
})

/** The marks of the two parts that a style can't change: see `heroPrepaintCss`. */
const PREPAINT = { title: { prepaint: 'title' }, aside: { prepaint: 'aside' } }

// `:root` wins over the one class of a style of `@rootnative/web`, which comes
// later in the head.
const BUTTON = ":root [data-prepaint='aside'] :is([role='button'], [role='link'])"
const ICON = "[aria-hidden='true']"
const TITLE = ":root [data-prepaint='title']"

/**
 * A font size or a line height in the form that `@rootnative/web` writes, so
 * the font size setting of the browser changes it too.
 */
function fontUnits(points: number): string {
  return `calc(var(--rn-font-unit, 0.0625rem) * ${points})`
}

/**
 * The CSS for the two parts of the phone render that a style can't give a
 * wider screen, for the HTML shell: the inside of a medium button, which the
 * library draws, and the line break of the title, which needs `::after`. The
 * two parts carry `PREPAINT` only on the phone render, so the CSS ends in the
 * commit of the wider layout.
 */
export function heroPrepaintCss(): string {
  const label = typography.titleMedium
  const { height, paddingVertical, icon } = MEDIUM_BUTTON
  // Two columns break the title after "Strong roots for". The HTML has a
  // space there. `normal` drops a space at the start of a line, which
  // `pre-wrap` keeps.
  return `@media (min-width: ${MEDIUM}px) {
  ${BUTTON} { min-height: ${height}px; padding-top: ${paddingVertical}px; padding-bottom: ${paddingVertical}px }
  ${BUTTON} > ${ICON} { width: ${icon}px; height: ${icon}px }
  ${BUTTON} > ${ICON} > * { font-size: ${icon}px }
  ${BUTTON} > :not(${ICON}) { font-size: ${fontUnits(label.fontSize)}; line-height: ${fontUnits(label.lineHeight)}; letter-spacing: ${label.letterSpacing}px }
}
@media (min-width: ${EXPANDED}px) {
  ${TITLE} { white-space: normal }
  ${TITLE} > :first-child::after { content: '\\A'; white-space: pre }
}
`
}
