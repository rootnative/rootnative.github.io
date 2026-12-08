import { Typography } from '@rootnative/components'
import { useState } from 'react'
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native'
import Svg, { Circle, G, Image as SvgImage, Path } from 'react-native-svg'

import { useGround } from '../lib/accent'
import { LIBRARIES, type Library } from '../lib/libraries'
import { MONO_FONT } from '../lib/typography'
import { wordmarkGeometry, type WordmarkLayout } from './wordmark'

/**
 * `wide` spreads the projects across the soil and scales with its box. `tall`
 * hangs them down a taproot at the left, in points, for a phone or a tablet.
 */
export type NetworkLayout = 'wide' | 'tall'

/** The design box of the wide layout: the width of the page content, and the depth of the soil. */
export const WIDE = { width: 1120, height: 600 }

/** Where the taproot leaves the network at the bottom, so the layers below can carry it on. */
export const TAPROOT_X = { wide: 1040 / WIDE.width, tall: 24 }

const TALL_HEIGHT = 640

/** A project on the network: its centre, its radius, and the node it hangs from. */
type Node = { name: string; x: number; y: number; r: number; parent?: string }

/**
 * The wide network. The four core projects, in the order of the site, hang
 * from the main roots under the i. The other three hang from the core project
 * they work with, and the taproot goes down from the last core project.
 */
const WIDE_NODES: Node[] = [
  { name: 'web', x: 300, y: 200, r: 46 },
  { name: 'ui', x: 590, y: 260, r: 46 },
  { name: 'inertia', x: 860, y: 220, r: 46 },
  { name: 'impulse', x: 1060, y: 160, r: 46 },
  { name: 'devhub', x: 130, y: 400, r: 32, parent: 'web' },
  { name: 'loupe', x: 450, y: 430, r: 32, parent: 'ui' },
  { name: 'game-engine', x: 760, y: 440, r: 32, parent: 'inertia' },
]

const T = TAPROOT_X.tall
const CHILD_X = 92
const TALL_NODES: Node[] = [
  { name: 'web', x: T, y: 74, r: 28 },
  { name: 'devhub', x: CHILD_X, y: 150, r: 19, parent: 'web' },
  { name: 'ui', x: T, y: 236, r: 28 },
  { name: 'loupe', x: CHILD_X, y: 312, r: 19, parent: 'ui' },
  { name: 'inertia', x: T, y: 398, r: 28 },
  { name: 'game-engine', x: CHILD_X, y: 474, r: 19, parent: 'inertia' },
  { name: 'impulse', x: T, y: 560, r: 28 },
]

/** The roots of the wide network that don't start under the i: from a core node to a side node, and the taproot. */
const WIDE_SIDE_ROOTS = [
  'M300 200 C230 260 170 320 130 400',
  'M590 260 C540 330 490 380 450 430',
  'M826 252 C784 300 770 380 760 440',
]
// From the right side of impulse, so it passes its label, then down to the layers.
const WIDE_TAPROOT = 'M1098 186 C1112 250 1100 330 1075 420 C1055 490 1040 540 1040 600'

/** Dashed threads between neighbours: the projects work together, not only through the core. */
const WIDE_THREADS = [
  'M130 400 C250 460 360 460 450 430',
  'M450 430 C560 480 660 480 760 440',
  'M300 200 C400 250 500 260 590 260',
  'M590 260 C690 240 780 220 860 220',
  'M860 220 C940 190 1000 170 1060 160',
  'M760 440 C780 500 800 560 810 600',
  'M130 400 C80 380 40 390 0 410',
  'M300 200 C220 170 120 160 0 175',
]
const TALL_THREADS = [
  `M${CHILD_X} 150 C${CHILD_X + 40} 210 ${CHILD_X + 40} 260 ${CHILD_X} 312 C${CHILD_X + 40} 370 ${CHILD_X + 40} 420 ${CHILD_X} 474`,
  `M${CHILD_X} 474 C${CHILD_X + 20} 540 ${CHILD_X + 60} 600 ${CHILD_X + 70} ${TALL_HEIGHT}`,
]

/** A short hair root under a letter. The length and the bend vary by letter, so the row looks grown. */
function hairRoot(x: number, index: number) {
  const length = 30 + ((index * 37) % 34)
  const bend = (index % 2 ? 1 : -1) * (8 + ((index * 13) % 12))
  return `M${x} 0 C${x} ${length * 0.5} ${x + bend} ${length * 0.7} ${x + bend * 1.4} ${length}`
}

/** loupe has no brand mark: a magnifier inside the four corners of a scan frame. */
function LoupeIcon({ x, y, size, color }: { x: number; y: number; size: number; color: string }) {
  const s = size / 24
  return (
    <G
      transform={`translate(${x - size / 2} ${y - size / 2}) scale(${s})`}
      fill="none"
      stroke={color}
      strokeWidth={2}
    >
      <Path d="M3 8V3h5M16 3h5v5M21 16v5h-5M8 21H3v-5" />
      <Circle cx={11.5} cy={11.5} r={3.5} />
      <Path d="M14.2 14.2L17 17" />
    </G>
  )
}

interface RootNetworkProps {
  layout: NetworkLayout
  /** The layout of the wordmark above, so the main roots start under its i. */
  wordmark: WordmarkLayout
}

/**
 * The projects as a root system under the wordmark. Decoration that repeats
 * the layers below, so it is hidden from a screen reader; the layers have the
 * names, the text and the links.
 */
export function RootNetwork({ layout, wordmark }: RootNetworkProps) {
  const ground = useGround()
  // The tall layout is in points, so it needs its own width. A phone is the
  // first guess, for the static export and the first frame.
  const [tallWidth, setTallWidth] = useState(350)
  const mark = wordmarkGeometry(wordmark)
  const wide = layout === 'wide'
  const width = wide ? WIDE.width : tallWidth
  const height = wide ? WIDE.height : TALL_HEIGHT
  const toWidth = width / mark.width
  const ox = mark.leaf.x * toWidth
  const nodes = wide ? WIDE_NODES : TALL_NODES
  const at = Object.fromEntries(nodes.map((node) => [node.name, node]))

  // A main root leaves the i straight down, then bends toward its node.
  const mainRoots = wide
    ? nodes
        .filter((node) => !node.parent)
        .map(({ x, y, r }) => `M${ox} 0 C${ox} 70 ${x + (ox - x) * 0.35} ${y - 90} ${x} ${y - r}`)
    : [`M${ox} 0 C${ox} 40 ${T} 10 ${T} 46`, `M${T} 74 L${T} ${TALL_HEIGHT}`]
  const sideRoots = wide
    ? WIDE_SIDE_ROOTS
    : nodes
        .filter((node) => node.parent)
        .map(({ x, y, r, parent }) => {
          const from = at[parent as string] as Node
          return `M${from.x} ${from.y} C${from.x + 10} ${from.y + 30} ${x - 40} ${y} ${x - r} ${y}`
        })

  return (
    <View
      aria-hidden
      onLayout={
        wide
          ? undefined
          : (event: LayoutChangeEvent) => setTallWidth(event.nativeEvent.layout.width)
      }
      style={
        wide ? [styles.box, { aspectRatio: WIDE.width / WIDE.height }] : [styles.box, { height }]
      }
    >
      <Svg width="100%" height="100%" viewBox={`0 0 ${width} ${height}`}>
        <G stroke={ground.root} fill="none" strokeLinecap="round">
          {mark.groundLetters.map((x, index) => (
            <Path
              key={`hair-${x}`}
              d={hairRoot(x * toWidth, index)}
              strokeWidth={2.5}
              opacity={0.55}
            />
          ))}
          {(wide ? WIDE_THREADS : TALL_THREADS).map((d) => (
            <Path key={d} d={d} strokeWidth={1.2} strokeDasharray="3 6" opacity={0.45} />
          ))}
          {mainRoots.map((d) => (
            <Path key={d} d={d} strokeWidth={wide ? 8 : 6} opacity={0.92} />
          ))}
          {sideRoots.map((d) => (
            <Path key={d} d={d} strokeWidth={wide ? 4 : 3} opacity={0.92} />
          ))}
          {wide ? <Path d={WIDE_TAPROOT} strokeWidth={9} opacity={0.92} /> : null}
        </G>

        {nodes.map(({ name, x, y, r }) => {
          const library = LIBRARIES.find((entry) => entry.name === name) as Library
          return (
            <G key={name}>
              <Circle
                cx={x}
                cy={y}
                r={r + (wide ? 8 : 6)}
                stroke={ground.ring}
                opacity={0.4}
                fill="none"
              />
              <Circle
                cx={x}
                cy={y}
                r={r}
                fill={ground.node}
                stroke={ground.ring}
                strokeWidth={r > 30 ? 3 : 2}
              />
              {library.mark ? (
                <SvgImage
                  href={library.mark}
                  x={x - r * 0.575}
                  y={y - r * 0.575}
                  width={r * 1.15}
                  height={r * 1.15}
                />
              ) : (
                <LoupeIcon x={x} y={y} size={r * 1.1} color={ground.onSoil} />
              )}
            </G>
          )
        })}
      </Svg>

      {/* The labels are text over the art, not SVG text. Their size stays the
          same at any width, and on @rootnative/web 0.1.0 an SVG text makes the
          server write a style element inside the <svg>, which breaks hydration
          of the static export (React error #418). */}
      {nodes.map(({ name, x, y, r }) => {
        const library = LIBRARIES.find((entry) => entry.name === name) as Library
        const position = wide
          ? [
              styles.labelWide,
              {
                left: `${(x / width) * 100}%` as const,
                top: `${((y + r + 14) / height) * 100}%` as const,
              },
            ]
          : { left: x + r + 16, top: y - 19 }
        return (
          <View key={name} style={[styles.label, position]}>
            <Typography variant="titleSmall" style={[styles.name, { color: ground.onSoil }]}>
              {name}
            </Typography>
            <Typography variant="labelSmall" style={[styles.kind, { color: ground.onSoilMuted }]}>
              {library.kind.toUpperCase()}
            </Typography>
          </View>
        )
      })}
    </View>
  )
}

/** The width of a centred label in the wide layout. */
const LABEL_WIDTH = 160

const styles = StyleSheet.create({
  box: {
    width: '100%',
  },
  label: {
    position: 'absolute',
  },
  labelWide: {
    width: LABEL_WIDTH,
    marginLeft: -LABEL_WIDTH / 2,
    alignItems: 'center',
  },
  name: {
    fontWeight: '700',
  },
  kind: {
    fontFamily: MONO_FONT,
    letterSpacing: 1.5,
    fontSize: 10,
  },
})
