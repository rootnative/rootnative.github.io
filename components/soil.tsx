import { Column, type ColumnProps } from '@rootnative/components'
import type { ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import Svg, { Circle, Defs, LinearGradient, Path, Pattern, Rect, Stop } from 'react-native-svg'

import { useGround } from '../lib/accent'

/**
 * The padding of the page at each side (the `lg` spacing token), and the
 * widest box of the page with that padding. A wider screen has a margin at
 * each side.
 */
export const PAGE_PADDING = 24
export const PAGE_MAX_WIDTH = 1168

/** The width of the page content. A band of soil is wider: it runs from edge to edge. */
export function PageWidth({ style, ...props }: ColumnProps) {
  return <Column px="lg" style={[styles.pageWidth, style]} {...props} />
}

/** The strip of grass on the ground line: three greens in a row of blades. */
export function Grass() {
  const ground = useGround()
  return (
    <View aria-hidden style={styles.grass}>
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern id="grass" width={14} height={14} patternUnits="userSpaceOnUse">
            <Rect width={6} height={14} fill={ground.grass[0]} />
            <Rect x={6} width={3} height={14} fill={ground.grass[1]} />
            <Rect x={9} width={5} height={14} fill={ground.grass[2]} />
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#grass)" />
      </Svg>
    </View>
  )
}

/** The soil of the hero: a band from edge to edge, darker at the bottom, with pebbles. */
export function SoilBand({ children }: { children: ReactNode }) {
  const ground = useGround()
  return (
    <View style={{ backgroundColor: ground.soil }}>
      <View aria-hidden style={StyleSheet.absoluteFill}>
        <Svg width="100%" height="100%">
          <Defs>
            <LinearGradient id="soil" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={ground.soil} />
              <Stop offset="1" stopColor={ground.soilDeep} />
            </LinearGradient>
            <Pattern id="pebbles" width={90} height={70} patternUnits="userSpaceOnUse">
              <Circle cx={12} cy={14} r={2} fill={ground.pebbles[0]} />
              <Circle cx={58} cy={40} r={3} fill={ground.pebbles[1]} />
              <Circle cx={80} cy={12} r={1.5} fill={ground.pebbles[2]} />
              <Circle cx={30} cy={58} r={2.5} fill={ground.pebbles[3]} />
            </Pattern>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#soil)" />
          <Rect width="100%" height="100%" fill="url(#pebbles)" opacity={0.7} />
        </Svg>
      </View>
      {children}
    </View>
  )
}

/** The wavy top edge of a layer of soil, in the colour of that layer. */
export function WaveEdge({ color, seed }: { color: string; seed: number }) {
  let d = 'M0 24 L0 12'
  for (let x = 0; x <= 1280; x += 40) {
    const y = 12 + Math.sin(x / 90 + seed) * 6 + Math.sin(x / 31 + seed * 2) * 2
    d += ` L${x} ${y.toFixed(1)}`
  }
  return (
    <View aria-hidden style={styles.edge}>
      <Svg width="100%" height="100%" viewBox="0 0 1280 24" preserveAspectRatio="none">
        <Path d={`${d} L1280 24 Z`} fill={color} />
      </Svg>
    </View>
  )
}

const styles = StyleSheet.create({
  pageWidth: {
    width: '100%',
    maxWidth: PAGE_MAX_WIDTH,
    marginHorizontal: 'auto',
  },
  grass: {
    height: 14,
  },
  edge: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: -22,
    height: 24,
    zIndex: 1,
  },
})
