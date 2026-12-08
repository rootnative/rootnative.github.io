import { Typography } from '@rootnative/components'
import { StyleSheet, View } from 'react-native'
import { useTheme } from '@rootnative/core'
import Svg, { Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg'

import { useAccent, useGround } from '../lib/accent'
import {
  WORDMARK_CAP_HEIGHT,
  WORDMARK_GLYPHS,
  WORDMARK_TRACKING,
  WORDMARK_X_HEIGHT,
  type WordmarkGlyph,
} from '../lib/wordmark'

/** `line` is one line for a wide screen; `stacked` is "Root" over "Natıve" for a phone. */
export type WordmarkLayout = 'line' | 'stacked'

/** The dotless i: the leaf of the logo is its dot. */
const DOTLESS_I = 'ı'

/** The design width of each layout. The art scales to the width of its box. */
const DESIGN_WIDTH: Record<WordmarkLayout, number> = { line: 1120, stacked: 350 }

/** The leaf is drawn at this wordmark scale; a smaller wordmark gets a smaller leaf. */
const LEAF_SCALE = 2.12

function glyph(char: string): WordmarkGlyph {
  const found = WORDMARK_GLYPHS[char]
  if (!found) {
    throw new Error(`lib/wordmark.ts has no glyph for "${char}": run yarn build:wordmark`)
  }
  return found
}

interface Line {
  text: string
  scale: number
  baseline: number
  glyphs: { char: string; x: number; center: number }[]
}

function placeLine(text: string, scale: number, baseline: number): Line {
  let x = 0
  const glyphs = [...text].map((char) => {
    const g = glyph(char)
    const placed = { char, x: x * scale, center: (x + (g.left + g.right) / 2) * scale }
    x += g.advance + WORDMARK_TRACKING
    return placed
  })
  return { text, scale, baseline, glyphs }
}

function lineWidth(text: string): number {
  const chars = [...text]
  const advance = chars
    .slice(0, -1)
    .reduce((sum, char) => sum + glyph(char).advance + WORDMARK_TRACKING, 0)
  return advance + glyph(chars[chars.length - 1] ?? DOTLESS_I).right
}

export interface WordmarkGeometry {
  width: number
  height: number
  lines: Line[]
  /** The top of the i, where the leaf grows. */
  leaf: { x: number; y: number; unit: number }
  /** The letters that stand on the ground, but the i: each one gets a hair root. */
  groundLetters: number[]
}

/** How much of the width the letters take: less than all of it, so the name doesn't shout. */
const FILL: Record<WordmarkLayout, number> = { line: 0.82, stacked: 0.86 }

/** Where each glyph and the leaf go, in the design units of the layout. */
export function wordmarkGeometry(layout: WordmarkLayout): WordmarkGeometry {
  const width = DESIGN_WIDTH[layout]
  if (layout === 'line') {
    const scale = (width * FILL.line) / lineWidth('Root Natıve')
    const unit = scale / LEAF_SCALE
    // Room above the capitals for the "Your app" label, which keeps its size
    // when the art scales down on a tablet.
    const baseline = Math.ceil(WORDMARK_X_HEIGHT * scale + 112 * unit + 6 + 22)
    const line = placeLine('Root Natıve', scale, baseline)
    return geometry(width, baseline + 4, [line], line, unit)
  }
  const scale = (width * FILL.stacked) / lineWidth('Natıve')
  const unit = scale / LEAF_SCALE
  const first = Math.ceil(WORDMARK_CAP_HEIGHT * scale + 4)
  // Room between the lines for the leaf and, beside it, the "Your app" label.
  const second = Math.ceil(first + 14 + WORDMARK_X_HEIGHT * scale + 112 * unit)
  const ground = placeLine('Natıve', scale, second)
  return geometry(width, second + 4, [placeLine('Root', scale, first), ground], ground, unit)
}

function geometry(
  width: number,
  height: number,
  lines: Line[],
  ground: Line,
  unit: number,
): WordmarkGeometry {
  const i = ground.glyphs.find(({ char }) => char === DOTLESS_I)
  if (!i) {
    throw new Error('the wordmark has no dotless i')
  }
  return {
    width,
    height,
    lines,
    leaf: { x: i.center, y: ground.baseline - WORDMARK_X_HEIGHT * ground.scale, unit },
    groundLetters: ground.glyphs
      .filter(({ char }) => char !== ' ' && char !== DOTLESS_I)
      .map(({ center }) => center),
  }
}

/**
 * The leaf of the logo, in place of the dot of the i: a stem and two leaves,
 * from the stem colour to the tip colour. `x` and `y` are the top of the i.
 */
function leafPaths(x: number, y: number, u: number) {
  const p = (dx: number, dy: number) => `${x + dx * u} ${y - dy * u}`
  return {
    stem: `M${p(0, 4)} C${p(0, 22)} ${p(2, 34)} ${p(4, 48)}`,
    left: `M${p(4, 40)} C${p(-30, 46)} ${p(-58, 76)} ${p(-58, 112)} C${p(-18, 108)} ${p(6, 80)} ${p(4, 40)}Z`,
    right: `M${p(4, 48)} C${p(36, 76)} ${p(78, 80)} ${p(110, 66)} C${p(88, 28)} ${p(40, 20)} ${p(4, 48)}Z`,
  }
}

/**
 * The end of a log in place of an o: bark the weight of the stroke of the
 * letter, so the word keeps its weight, and a wood face where the counter was,
 * with growth rings, the pith and a crack.
 */
function Log({
  id,
  cx,
  cy,
  rx,
  ry,
}: {
  id: string
  cx: number
  cy: number
  rx: number
  ry: number
}) {
  const { wood } = useGround()
  // The counter of an Inter Black o is about half its width.
  const inner = 0.56
  const ticks = Array.from({ length: 16 }, (_, index) => {
    const angle = (index / 16) * Math.PI * 2 + ((index * 7) % 5) * 0.05
    const from = inner + 0.1 + ((index * 3) % 4) * 0.03
    const to = 0.9 - ((index * 5) % 3) * 0.07
    return `M${cx + Math.cos(angle) * rx * from} ${cy + Math.sin(angle) * ry * from}L${cx + Math.cos(angle + 0.04) * rx * to} ${cy + Math.sin(angle + 0.04) * ry * to}`
  })
  // A drying crack: from the rim of the heartwood in toward the pith, jagged,
  // and stopping short of the centre.
  const at = (radius: number, angle: number) =>
    `${cx + Math.cos(angle) * rx * inner * radius} ${cy + Math.sin(angle) * ry * inner * radius}`
  const crack = `M${at(1, -0.9)} L${at(0.78, -0.82)} L${at(0.62, -0.95)} L${at(0.44, -0.86)}`
  return (
    <G>
      <Defs>
        <RadialGradient id={`${id}-heart`} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={wood.heart} />
          <Stop offset="1" stopColor={wood.heartEdge} />
        </RadialGradient>
      </Defs>
      <Ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={wood.bark} />
      <Path
        d={ticks.join('')}
        stroke={wood.barkLine}
        strokeWidth={rx * 0.035}
        strokeLinecap="round"
      />
      <Ellipse
        cx={cx}
        cy={cy}
        rx={rx * (inner + 0.05)}
        ry={ry * (inner + 0.05)}
        fill={wood.sapwood}
      />
      <Ellipse cx={cx} cy={cy} rx={rx * inner} ry={ry * inner} fill={`url(#${id}-heart)`} />
      {[0.8, 0.6, 0.42, 0.25].map((ring) => (
        <Ellipse
          key={ring}
          cx={cx + rx * 0.02}
          cy={cy - ry * 0.02}
          rx={rx * inner * ring}
          ry={ry * inner * ring * 0.96}
          stroke={wood.ring}
          strokeWidth={rx * 0.02}
          fill="none"
        />
      ))}
      <Ellipse
        cx={cx + rx * 0.02}
        cy={cy - ry * 0.02}
        rx={rx * 0.05}
        ry={ry * 0.05}
        fill={wood.pith}
      />
      <Path
        d={crack}
        stroke={wood.barkLine}
        strokeWidth={rx * 0.045}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </G>
  )
}

/** An arrow from the "Your app" label to the leaf, with its head at the leaf. */
function arrowPath(
  from: [number, number],
  via: [number, number],
  to: [number, number],
  head: number,
) {
  const angle = Math.atan2(to[1] - via[1], to[0] - via[0])
  const wing = (turn: number) =>
    `${to[0] - Math.cos(angle + turn) * head} ${to[1] - Math.sin(angle + turn) * head}`
  return {
    line: `M${from[0]} ${from[1]} Q${via[0]} ${via[1]} ${to[0]} ${to[1]}`,
    head: `M${wing(0.5)} L${to[0]} ${to[1]} L${wing(-0.5)}`,
  }
}

interface WordmarkProps {
  layout: WordmarkLayout
}

/**
 * The name of the org, large, standing on the ground: "Root Natıve" in Inter
 * Black as fixed paths. The two o's are the ends of logs, and the leaf of the
 * logo is the dot of the i, marked as your app. The tagline is the `<h1>`; this
 * is art with a label.
 */
export function Wordmark({ layout }: WordmarkProps) {
  const theme = useTheme()
  const ground = useGround()
  const accent = useAccent()
  const { width, height, lines, leaf } = wordmarkGeometry(layout)
  const paths = leafPaths(leaf.x, leaf.y, leaf.unit)
  const u = leaf.unit
  const stacked = layout === 'stacked'

  // Where the callout goes. On one line it stands on the capitals left of the
  // leaf and grows upward, so it never covers a letter. When stacked it is
  // beside the leaf, between the lines, so the sky above "Root" stays clear.
  const groundLine = lines[lines.length - 1]
  const capTop = groundLine ? groundLine.baseline - WORDMARK_CAP_HEIGHT * groundLine.scale : 0
  const label = stacked
    ? { x: leaf.x + 120 * u, y: leaf.y - 112 * u }
    : { x: leaf.x - 124 * u, y: capTop - 10 }
  const arrow = stacked
    ? arrowPath(
        [label.x - 4, label.y + 10],
        [leaf.x + 118 * u, leaf.y - 96 * u],
        [leaf.x + 104 * u, leaf.y - 74 * u],
        6,
      )
    : arrowPath(
        [label.x + 8 * u, capTop - 30],
        [leaf.x - 84 * u, leaf.y - 112 * u],
        [leaf.x - 44 * u, leaf.y - 84 * u],
        9 * u,
      )

  return (
    <View
      role="img"
      accessibilityLabel="Root Native"
      style={[styles.box, { aspectRatio: width / height }]}
    >
      <Svg width="100%" height="100%" viewBox={`0 0 ${width} ${height}`}>
        <Defs>
          <LinearGradient id="wordmark-leaf" x1="0" y1="1" x2="1" y2="0">
            <Stop offset="0" stopColor={ground.leaf[0]} />
            <Stop offset="1" stopColor={ground.leaf[1]} />
          </LinearGradient>
        </Defs>
        {lines.map(({ text, scale, baseline, glyphs }, lineIndex) => (
          <G key={text} fill={ground.wordmark}>
            {glyphs.map(({ char, x }, index) => {
              const g = glyph(char)
              if (char === 'o') {
                return (
                  <Log
                    key={`${char}${index}`}
                    id={`log-${lineIndex}-${index}`}
                    cx={x + ((g.left + g.right) / 2) * scale}
                    cy={baseline + ((g.top + g.bottom) / 2) * scale}
                    rx={((g.right - g.left) / 2) * scale}
                    ry={((g.bottom - g.top) / 2) * scale}
                  />
                )
              }
              return (
                <Path
                  key={`${char}${index}`}
                  d={g.d}
                  transform={`translate(${x} ${baseline}) scale(${scale})`}
                />
              )
            })}
          </G>
        ))}
        <Path
          d={paths.stem}
          stroke={ground.grass[2]}
          strokeWidth={8 * u}
          strokeLinecap="round"
          fill="none"
        />
        <Path d={paths.left} fill="url(#wordmark-leaf)" />
        <Path d={paths.right} fill="url(#wordmark-leaf)" />
        <G stroke={accent.text} strokeWidth={stacked ? 1.6 : 2.2} fill="none" strokeLinecap="round">
          <Path d={arrow.line} />
          <Path d={arrow.head} strokeLinejoin="round" />
        </G>
      </Svg>
      {/* Text over the art, not SVG text, as in `RootNetwork`. On one line the
          label ends at its point, so it grows to the left. */}
      <View
        style={[
          styles.anchor,
          { left: `${(label.x / width) * 100}%`, top: `${(label.y / height) * 100}%` },
        ]}
      >
        <View style={stacked ? styles.labelStacked : styles.labelLine}>
          <Typography
            variant={stacked ? 'titleSmall' : 'titleMedium'}
            style={[
              styles.labelTitle,
              stacked ? styles.start : styles.end,
              { color: theme.colors.onBackground },
            ]}
          >
            Your app
          </Typography>
          <Typography
            variant="bodySmall"
            style={[stacked ? styles.start : styles.end, { color: theme.colors.onSurfaceVariant }]}
          >
            {stacked ? 'grows here' : 'grows on these roots'}
          </Typography>
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  box: {
    width: '100%',
  },
  anchor: {
    position: 'absolute',
    width: 0,
  },
  labelLine: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 180,
  },
  labelStacked: {
    position: 'absolute',
    left: 4,
    width: 112,
  },
  labelTitle: {
    fontWeight: '800',
  },
  start: {
    textAlign: 'left',
  },
  end: {
    textAlign: 'right',
  },
})
