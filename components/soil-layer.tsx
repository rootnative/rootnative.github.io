import { Column, Grid, Row, Typography } from '@rootnative/components'
import { Children, type ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import Svg, { Path } from 'react-native-svg'

import { useGround } from '../lib/accent'
import { MONO_FONT } from '../lib/typography'
import { TAPROOT_X, type NetworkLayout } from './root-network'
import { PageWidth, WaveEdge } from './soil'

/** The width of the taproot in each layer: it thins as it goes down. */
const TAPROOT_WIDTH = { wide: [8, 6, 5], tall: [6, 5, 4] }

/** On a phone the cards start right of the taproot, and a short root runs to each one. */
const TALL_INDENT = 56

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
  children: ReactNode
}

/**
 * A layer of soil below the hero: a band from edge to edge, with its depth,
 * its title, and its cards. The taproot of the hero runs on through each layer
 * to the bedrock.
 */
export function SoilLayer({
  index,
  depth,
  title,
  description,
  layout,
  columns = 3,
  children,
}: SoilLayerProps) {
  const ground = useGround()
  const tone = ground.layers[index % ground.layers.length] ?? ground.layers[0]
  const wide = layout === 'wide'
  const taprootWidth = TAPROOT_WIDTH[layout][index] ?? 4
  const taproot = wide
    ? { left: `${TAPROOT_X.wide * 100}%` as const, marginLeft: -taprootWidth / 2 }
    : { left: TAPROOT_X.tall - taprootWidth / 2 }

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
      style={[wide ? styles.descriptionWide : undefined, { color: tone?.muted }]}
    >
      {description}
    </Typography>
  )

  return (
    <View style={{ backgroundColor: tone?.color }}>
      <WaveEdge color={tone?.color ?? ground.soil} seed={index * 2 + 1} />
      {/* Above the wavy edge, so the taproot runs on over it from the layer above. */}
      <PageWidth style={styles.content}>
        <View style={wide ? styles.innerWide : styles.innerTall}>
          <View
            aria-hidden
            style={[styles.taproot, taproot, { width: taprootWidth, backgroundColor: ground.root }]}
          />
          {wide ? (
            <View aria-hidden style={[styles.sideRoots, { left: `${TAPROOT_X.wide * 100}%` }]}>
              <Svg width="100%" height="100%" viewBox="0 0 120 240">
                <Path
                  d="M60 80 C40 98 20 108 0 116"
                  stroke={ground.root}
                  strokeWidth={4 - index}
                  fill="none"
                  strokeLinecap="round"
                />
                <Path
                  d="M60 140 C80 160 96 176 110 200"
                  stroke={ground.root}
                  strokeWidth={2}
                  fill="none"
                  strokeLinecap="round"
                />
              </Svg>
            </View>
          ) : null}

          {/* The heading is above the cards, so the cards take the full width:
              beside a heading column, three cards were too narrow for their text. */}
          {wide ? (
            <Column gap="xl" style={styles.wideColumn}>
              <Row justify="space-between" align="flex-end" gap="xl" wrap>
                {name}
                {text}
              </Row>
              <Grid columns={columns} gap="lg">
                {Children.map(children, (child) => (
                  <Grid.Cell>{child}</Grid.Cell>
                ))}
              </Grid>
            </Column>
          ) : (
            <Column gap="lg" style={styles.tallColumn}>
              <Column gap="sm">
                {name}
                {text}
              </Column>
              {Children.map(children, (child) => (
                <View>
                  <View aria-hidden style={[styles.connector, { backgroundColor: ground.root }]} />
                  {child}
                </View>
              ))}
            </Column>
          )}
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
    paddingVertical: 88,
  },
  innerTall: {
    paddingVertical: 44,
  },
  taproot: {
    position: 'absolute',
    top: -24,
    bottom: -14,
    zIndex: 2,
  },
  sideRoots: {
    position: 'absolute',
    top: '45%',
    marginLeft: -60,
    width: 120,
    height: 240,
    zIndex: 1,
  },
  // The gap on the right is for the taproot.
  wideColumn: {
    paddingRight: 130,
  },
  descriptionWide: {
    maxWidth: 440,
  },
  tallColumn: {
    paddingLeft: TALL_INDENT,
  },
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
  },
})
