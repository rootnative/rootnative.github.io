import { Column, Grid, Row, Typography } from '@rootnative/components'
import { breakpoints } from '@rootnative/core'
import { Motion, useInterpolatedStyle, useInView } from '@rootnative/inertia'
import {
  Extrapolation,
  interpolate,
  useAnimatedProps,
  type SharedValue,
} from '@rootnative/inertia/reanimated'
import { Children, useRef, type ReactNode } from 'react'
import { StyleSheet, View, type ViewInstance, type ViewProps, type ViewStyle } from 'react-native'
import Svg from 'react-native-svg'

import { useGround } from '../lib/accent'
import { ENTRANCE_MARKER, GROW, STAGGER_INTERVAL } from '../lib/motion'
import { lightTheme } from '../lib/theme'
import { MONO_FONT } from '../lib/typography'
import { GAUGE_ROOM } from './depth-gauge'
import { Reveal } from './reveal'
import {
  AnimatedPath,
  pathLength,
  TAPROOT_ARRIVES,
  TAPROOT_X,
  type NetworkLayout,
} from './root-network'
import { PageWidth, WaveEdge } from './soil'
import { SOIL_LIFE, SoilLife } from './soil-life'

/** The width of the taproot in each layer: it thins as it goes down. */
const TAPROOT_WIDTH = { wide: [8, 6, 5], tall: [6, 5, 4] }

/** The space above and below the content of a layer. */
const PADDING = { wide: 88, tall: 44 }

/** The gap on the right of the wide content, for the taproot. */
const WIDE_RIGHT = 130

const DESCRIPTION_MAX_WIDTH = 440

const { spacing } = lightTheme

// The static HTML has the tall layout at each width: rule 2 of the
// static-export rules. A `fromExpanded` style gives it the values of the wide
// layout from that width up, until the script renders the wide layout. Change
// the two together.
const fromExpanded = (style: ViewStyle) => ({
  unstable_minWidth: { [breakpoints.expanded]: style },
})

/** The taproot of each layer, in each layout. */
const TAPROOTS = TAPROOT_WIDTH.wide.map((wideWidth, index) => {
  const tallWidth = TAPROOT_WIDTH.tall[index] ?? wideWidth
  const wide = {
    left: `${TAPROOT_X.wide * 100}%`,
    marginLeft: -wideWidth / 2,
    width: wideWidth,
  } as const
  return StyleSheet.create({
    wide,
    tall: { left: TAPROOT_X.tall - tallWidth / 2, width: tallWidth, ...fromExpanded(wide) },
  })
})

/**
 * The burrows of the animals of a layer, in the padding above the heading and
 * below the cards. The bottom one stays above the wavy edge of the next layer.
 */
const LANES = {
  wide: { top: 38, bottom: 54, bend: 7 },
  tall: { top: 18, bottom: 33, bend: 4 },
}

/**
 * On a phone the cards start right of the taproot, and a short root runs to
 * each one. The gap is small, so the cards get most of the width of a phone.
 */
const TALL_INDENT = TAPROOT_X.tall + 16

/**
 * The taproot starts to grow when this share of the layer is in view. A layer
 * is higher than most screens, so the share is small.
 */
const DIG = { amount: 0.08, transition: 'grow' } as const

interface SideRootProps {
  d: string
  stroke: string
  strokeWidth: number
  /** The growth of the taproot of the layer, from 0 to 1. */
  dig: SharedValue<number>
  /** The side root starts when the taproot is this far. */
  from: number
}

/** A root that leaves the taproot of a layer when the taproot gets to it. */
function SideRoot({ d, stroke, strokeWidth, dig, from }: SideRootProps) {
  const length = pathLength(d)
  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: length * interpolate(dig.value, [from, 1], [1, 0], Extrapolation.CLAMP),
  }))
  return (
    <AnimatedPath
      d={d}
      stroke={stroke}
      strokeWidth={strokeWidth}
      fill="none"
      strokeLinecap="round"
      // The gap is longer than the path: see `Root` in `root-network`.
      strokeDasharray={[length, length * 2]}
      animatedProps={animatedProps}
    />
  )
}

interface SoilLayerProps {
  /** Which layer from the top: it sets the colour. */
  index: number
  /** The depth label, as `01 · TOPSOIL`. */
  depth: string
  title: string
  description: string
  layout: NetworkLayout
  /** The cards in a row on a wide screen. */
  columns?: number
  /** Reports the place of the layer, for the depth gauge. */
  onLayout?: ViewProps['onLayout']
  children: ReactNode
}

/**
 * A layer of soil below the hero: a band from edge to edge, with its depth,
 * its title, and its cards. The taproot of the hero runs on through each layer
 * to the bedrock.
 *
 * Each part comes in when the visitor scrolls to it: the taproot grows down
 * through the layer, and the heading and each card rise in.
 */
export function SoilLayer({
  index,
  depth,
  title,
  description,
  layout,
  columns = 3,
  onLayout,
  children,
}: SoilLayerProps) {
  const ground = useGround()
  const layerRef = useRef<ViewInstance>(null)
  const dig = useInView(layerRef, DIG)
  // The taproot is a view, not a path, so it grows by its scale from the top.
  const taprootGrowth = useInterpolatedStyle(dig, { scaleY: [0, 1] })
  const tone = ground.layers[index % ground.layers.length] ?? ground.layers[0]
  const wide = layout === 'wide'
  const taproot = (TAPROOTS[index] ?? TAPROOTS[TAPROOTS.length - 1])?.[layout]

  const name = (
    <Column gap="sm">
      <Typography variant="labelMedium" style={[styles.depth, { color: tone?.muted }]}>
        {depth}
      </Typography>
      <Typography
        level={2}
        variant="headlineLarge"
        style={[styles.title, { color: ground.onSoil }]}
      >
        {title}
      </Typography>
    </Column>
  )
  const text = (
    <Typography
      variant="bodyLarge"
      style={[wide ? styles.descriptionWide : styles.descriptionTall, { color: tone?.muted }]}
    >
      {description}
    </Typography>
  )

  return (
    <View ref={layerRef} onLayout={onLayout} style={{ backgroundColor: tone?.color }}>
      <WaveEdge color={tone?.color ?? ground.soil} seed={index * 2 + 1} />
      <SoilLife creatures={SOIL_LIFE.layers[index] ?? []} lanes={LANES[layout]} />
      {/* Above the wavy edge, so the taproot runs on over it from the layer above. */}
      <PageWidth style={styles.content}>
        <View style={wide ? styles.innerWide : styles.innerTall}>
          {/* Two layers, each with a scale of its own. The outer one waits for
              the taproot of the hero, which matters only when a high screen
              shows this layer at the load. The inner one waits for the scroll. */}
          <Motion.View
            aria-hidden
            initial={{ scaleY: 0 }}
            animate={{ scaleY: 1 }}
            transition={{ ...GROW, delay: TAPROOT_ARRIVES[layout] }}
            style={[styles.taproot, taproot]}
          >
            <Motion.View
              dataSet={ENTRANCE_MARKER}
              style={[styles.taprootFill, { backgroundColor: ground.root }, taprootGrowth]}
            />
          </Motion.View>
          {wide ? (
            <View aria-hidden style={[styles.sideRoots, { left: `${TAPROOT_X.wide * 100}%` }]}>
              <Svg width="100%" height="100%" viewBox="0 0 120 240">
                <SideRoot
                  d="M60 80 C40 98 20 108 0 116"
                  stroke={ground.root}
                  strokeWidth={4 - index}
                  dig={dig}
                  from={0.5}
                />
                <SideRoot
                  d="M60 140 C80 160 96 176 110 200"
                  stroke={ground.root}
                  strokeWidth={2}
                  dig={dig}
                  from={0.65}
                />
              </Svg>
            </View>
          ) : null}

          {/* The heading is above the cards, so the cards take the full width:
              beside a heading column, three cards were too narrow for their text. */}
          <Column gap={wide ? 'xl' : 'lg'} style={wide ? styles.wideColumn : styles.tallColumn}>
            <Reveal>
              {wide ? (
                <Row justify="space-between" align="flex-end" gap="xl" wrap>
                  {name}
                  {text}
                </Row>
              ) : (
                <Column gap="sm" style={styles.tallHeading}>
                  {name}
                  {text}
                </Column>
              )}
            </Reveal>
            {/* One grid in both layouts: it writes the columns of each width
                as CSS, so the static HTML has the cards of a wide screen. */}
            <Grid columns={{ compact: 1, expanded: columns }} gap="lg">
              {Children.map(children, (child, cardIndex) => (
                <Grid.Cell>
                  {/* The cards of one row come into view together, so each one waits for the card before it. */}
                  <Reveal
                    delay={wide ? (cardIndex % columns) * STAGGER_INTERVAL : undefined}
                    style={styles.fill}
                  >
                    {wide ? null : (
                      <View
                        aria-hidden
                        style={[styles.connector, { backgroundColor: ground.root }]}
                      />
                    )}
                    {child}
                  </Reveal>
                </Grid.Cell>
              ))}
            </Grid>
          </Column>
        </View>
      </PageWidth>
    </View>
  )
}

const styles = StyleSheet.create({
  content: {
    zIndex: 2,
  },
  innerWide: {
    paddingVertical: PADDING.wide,
  },
  innerTall: {
    paddingVertical: PADDING.tall,
    ...fromExpanded({ paddingTop: PADDING.wide, paddingBottom: PADDING.wide }),
  },
  taproot: {
    position: 'absolute',
    top: -24,
    bottom: -14,
    zIndex: 2,
    transformOrigin: 'top',
  },
  taprootFill: {
    flex: 1,
    transformOrigin: 'top',
  },
  fill: {
    flex: 1,
  },
  sideRoots: {
    position: 'absolute',
    top: '45%',
    marginLeft: -60,
    width: 120,
    height: 240,
    zIndex: 1,
  },
  wideColumn: {
    paddingRight: WIDE_RIGHT,
  },
  descriptionWide: {
    maxWidth: DESCRIPTION_MAX_WIDTH,
  },
  descriptionTall: fromExpanded({ maxWidth: DESCRIPTION_MAX_WIDTH }),
  tallColumn: {
    paddingLeft: TALL_INDENT,
    // The cards stop short of the depth gauge at the right edge.
    paddingRight: GAUGE_ROOM,
    ...fromExpanded({ paddingLeft: 0, paddingRight: WIDE_RIGHT, gap: spacing.xl }),
  },
  // The `Row` of the wide layout.
  tallHeading: fromExpanded({
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    gap: spacing.xl,
  }),
  depth: {
    fontFamily: MONO_FONT,
    letterSpacing: 2.5,
    fontWeight: '700',
  },
  title: {
    fontWeight: '800',
    letterSpacing: -1,
  },
  connector: {
    position: 'absolute',
    left: TAPROOT_X.tall - TALL_INDENT,
    top: 30,
    width: TALL_INDENT - TAPROOT_X.tall,
    height: 2,
    opacity: 0.8,
    ...fromExpanded({ display: 'none' }),
  },
})
