import { Typography } from '@rootnative/components'
import { breakpoints, useTheme } from '@rootnative/core'
import { Motion, useAnimation, useAnimator, useShouldReduceMotion } from '@rootnative/inertia'
import {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  type SharedValue,
} from '@rootnative/inertia/reanimated'
import { useEffect, useEffectEvent, useMemo, useRef } from 'react'
import { Pressable, StyleSheet, View, type ViewInstance, type ViewStyle } from 'react-native'
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  RadialGradient,
  Stop,
} from 'react-native-svg'

import { useAccent, useGround } from '../lib/accent'
import { useChristmas, useNewYearMidnight, useSeason } from '../lib/day-mode'
import { LOG_DROP, type Impact, type LogTrack } from '../lib/log-drop'
import { ENTRANCE, ENTRANCE_MARKER, GROW, GROWTH_START, POP } from '../lib/motion'
import { useOnScreen } from '../lib/use-on-screen'
import {
  WORDMARK_CAP_HEIGHT,
  WORDMARK_GLYPHS,
  WORDMARK_TRACKING,
  WORDMARK_X_HEIGHT,
  type WordmarkGlyph,
} from '../lib/wordmark'

/**
 * The wordmark is one line at each size. `small` is for a phone: its design
 * units are about one point, so the label and its arrow keep a size that a
 * person can read.
 */
export type WordmarkSize = 'small' | 'large'

/**
 * The size at each breakpoint. The static HTML has the small size at each
 * width, so from `medium` up the style `smallAsLarge` moves its letters to
 * the place of the large ones.
 */
export const WORDMARK_SIZE = { compact: 'small', medium: 'large' } as const

/** The dotless i: the leaf of the logo is its dot. */
const DOTLESS_I = 'ı'

/** The design width of each size. The art scales to the width of its box. */
const DESIGN_WIDTH: Record<WordmarkSize, number> = { small: 350, large: 1120 }

const TEXT = 'Root Natıve'

/** The leaf is drawn at this wordmark scale; a smaller wordmark gets a smaller leaf. */
const LEAF_SCALE = 2.12

/** The box of the sapling around the top of the i, in leaf units. It grows from the middle of its bottom edge. */
const SAPLING_BOX = { left: 64, right: 116, top: 118 }

/**
 * A log starts this far above the start of the physics run, in points. The
 * run is in log sizes, and a small wordmark has small logs: without this, the
 * logs of a phone start in the middle of the page.
 */
const LOG_LEAD_IN = 400

/** How far the wind leans the sapling, in degrees. It leans to one side and comes back. */
const SAPLING_SWAY = 4

/** The "Your app" label comes in when the sapling is almost at its size. */
const CALLOUT_DELAY = GROWTH_START + 900

/**
 * The shake of the letters when a log lands. The hardest landing lifts a
 * letter beside the logs by `hop` log radii and tips it away from the logs by
 * `tilt` degrees. The hardest hit on the side of the R or the t tips that
 * letter by `lean` degrees.
 */
const SHAKE = { hop: 0.16, tilt: 2, lean: 5 }
/**
 * A letter this near to the logs moves in full, and the motion is gone
 * `reach` further out, in log radii. The shake gets to a letter `lag`
 * milliseconds later for each radius.
 */
const SHAKE_FALLOFF = { near: 3, reach: 7, lag: 12 }

/**
 * The Christmas cap on the R, in glyph units from the origin of the letter:
 * the box of the art, the middle of the brim, and the slant in degrees.
 */
const CAP_LETTER = 'R'
const CAP_BOX = { x: -20, y: -122, width: 80, height: 66 }
const CAP_BRIM = { x: 25, y: -74 }
const CAP_SLANT = -13
/** The cap comes when the letters are almost still. */
const CAP_DELAY = GROWTH_START + 700

/** One cloud of dust on a board of 100 by 60, with the ground at the bottom. It opens to the right. */
const DUST_BOARD = { width: 100, height: 60 }
const DUST_BLOBS = [
  { cx: 24, cy: 46, r: 18 },
  { cx: 50, cy: 36, r: 24 },
  { cx: 78, cy: 48, r: 15 },
]
/**
 * The width of the cloud of the hardest landing and how far from the middle
 * of the log it starts, in log radii, and the time it stays, in milliseconds.
 */
const DUST_SIZE = 1.5
const DUST_START = 0.4
const DUST_LIFE = 650
/**
 * The life of a cloud: it shows at once, it moves fast at first, and it is
 * gone at the end. `spread` and `rise` are the travel in percent of its size.
 */
const DUST_PATH = {
  at: [0, 0.1, 0.5, 1],
  travel: [0, 0.35, 0.8, 1],
  opacity: [0, 0.6, 0.45, 0],
  scale: [0.35, 0.65, 0.9, 1.1],
  spread: 70,
  rise: 35,
}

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

/**
 * How much of the width the letters take: less than all of it, so the name
 * doesn't shout. A phone has less width, so the letters take all of it, and
 * the sun and the moon of `Sky` stand above the e.
 */
const FILL: Record<WordmarkSize, number> = { small: 1, large: 0.82 }

/** Where each glyph and the leaf go, in the design units of the size. */
export function wordmarkGeometry(size: WordmarkSize): WordmarkGeometry {
  const width = DESIGN_WIDTH[size]
  const scale = (width * FILL[size]) / lineWidth(TEXT)
  const unit = scale / LEAF_SCALE
  // Room above the capitals for the "Your app" label, which keeps its size
  // when the art scales down. The small label has two lines of about 18 units.
  const baseline =
    size === 'small'
      ? Math.ceil(WORDMARK_CAP_HEIGHT * scale + 48)
      : Math.ceil(WORDMARK_X_HEIGHT * scale + 112 * unit + 6 + 22)
  const line = placeLine(TEXT, scale, baseline)
  return geometry(width, baseline + 4, [line], line, unit)
}

/**
 * The box of the small wordmark that puts its letters where the large
 * wordmark has them, at the same size, in a box of the same height.
 *
 * Each value is in percent of the width of the box around the wordmark, so it
 * is correct at each width. The letters of each size start at x 0. The top
 * margin is less than 0, so the box goes over the buttons above it: with no
 * pointer events, a click still gets to them.
 */
function smallAsLargeBox(): ViewStyle {
  const small = wordmarkGeometry('small')
  const large = wordmarkGeometry('large')
  const smallLine = small.lines[small.lines.length - 1]
  const largeLine = large.lines[large.lines.length - 1]
  if (!smallLine || !largeLine) return {}
  const ratio = largeLine.scale / large.width / (smallLine.scale / small.width)
  const top = largeLine.baseline / large.width - (ratio * smallLine.baseline) / small.width
  const bottom = large.height / large.width - top - (ratio * small.height) / small.width
  const percent = (fraction: number) => `${fraction * 100}%` as const
  return {
    width: percent(ratio),
    marginTop: percent(top),
    marginBottom: percent(bottom),
    pointerEvents: 'none',
  }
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

interface LogPlace {
  id: string
  cx: number
  cy: number
  rx: number
  ry: number
}

/** Each o of the wordmark, from left to right. */
function logPlaces(lines: Line[]): LogPlace[] {
  return lines.flatMap(({ scale, baseline, glyphs }, lineIndex) =>
    glyphs.flatMap(({ char, x }, index) => {
      if (char !== 'o') {
        return []
      }
      const g = glyph(char)
      return [
        {
          id: `log-${lineIndex}-${index}`,
          cx: x + ((g.left + g.right) / 2) * scale,
          cy: baseline + ((g.top + g.bottom) / 2) * scale,
          rx: ((g.right - g.left) / 2) * scale,
          ry: ((g.bottom - g.top) / 2) * scale,
        },
      ]
    }),
  )
}

interface FallingLogProps {
  place: LogPlace
  track: LogTrack
  /** The radius of the physics run, in the units of the art: half the distance between the two logs. */
  radius: number
  clock: SharedValue<number>
  width: number
  height: number
}

/**
 * One log on its way down. It starts above the page, hidden by an animated
 * style, so it has the entrance marker by hand: rule 4 of the static export.
 */
function FallingLog({ place, track, radius, clock, width, height }: FallingLogProps) {
  const { id, cx, cy, rx, ry } = place
  // A translate in percent is a share of the size of the log itself, so one
  // table is correct at each size of the wordmark and needs no measurement.
  const path = useMemo(
    () => ({
      x: track.x.map((value) => (value * radius * 50) / rx),
      y: track.y.map((value) => (value * radius * 50) / ry),
      lead: track.lead.map((share) => -share * LOG_LEAD_IN),
    }),
    [track, radius, rx, ry],
  )
  const dropStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: `${interpolate(clock.value, LOG_DROP.input, path.x)}%` as const },
      { translateY: `${interpolate(clock.value, LOG_DROP.input, path.y)}%` as const },
      { translateY: interpolate(clock.value, LOG_DROP.input, path.lead) },
      { rotate: `${interpolate(clock.value, LOG_DROP.input, track.rotate)}deg` },
    ],
  }))

  return (
    <Motion.View
      dataSet={ENTRANCE_MARKER}
      style={[
        styles.piece,
        {
          left: `${((cx - rx) / width) * 100}%`,
          top: `${((cy - ry) / height) * 100}%`,
          width: `${((rx * 2) / width) * 100}%`,
          height: `${((ry * 2) / height) * 100}%`,
        },
        dropStyle,
      ]}
    >
      <Svg width="100%" height="100%" viewBox={`${cx - rx} ${cy - ry} ${rx * 2} ${ry * 2}`}>
        <Log id={id} cx={cx} cy={cy} rx={rx} ry={ry} />
      </Svg>
    </Motion.View>
  )
}

interface LetterShake {
  /** The share of the full motion, from 0 to 1. */
  gain: number
  /** A letter left of the logs tips to the left, and one right of them to the right. */
  side: -1 | 1
  /** A log can hit the side of this letter: 0 is the R, 1 is the t. */
  neighbour: 0 | 1 | null
  /** How late the shake of the ground gets to the letter, on the clock. */
  lag: number
}

/** How a landing moves the letter at `index`, or `null` for a letter that stays. */
function letterShake(
  glyphs: Line['glyphs'],
  index: number,
  slot: number,
  radius: number,
): LetterShake | null {
  const letter = glyphs[index]
  // The sapling stands on the i, so the i stays.
  if (!letter || letter.char === ' ' || letter.char === DOTLESS_I || radius === 0) {
    return null
  }
  const distance = Math.abs(letter.center - slot) / radius
  const gain = Math.min(1, Math.max(0, 1 - (distance - SHAKE_FALLOFF.near) / SHAKE_FALLOFF.reach))
  if (gain === 0) {
    return null
  }
  const beforeLog = glyphs[index + 1]?.char === 'o'
  const afterLog = glyphs[index - 1]?.char === 'o'
  return {
    gain,
    side: letter.center < slot ? -1 : 1,
    neighbour: beforeLog ? 0 : afterLog ? 1 : null,
    // A track is 0 from `calm` to the end, so a letter can be this late and no later.
    lag: Math.min((distance * SHAKE_FALLOFF.lag) / LOG_DROP.duration, 1 - LOG_DROP.shake.calm),
  }
}

/** The cap, drawn around the middle of its brim. The tip hangs down on the left. */
function ChristmasCap() {
  const { cap } = useGround().season
  return (
    <Svg
      width="100%"
      height="100%"
      viewBox={`${CAP_BOX.x} ${CAP_BOX.y} ${CAP_BOX.width} ${CAP_BOX.height}`}
    >
      <G transform={`translate(${CAP_BRIM.x} ${CAP_BRIM.y}) rotate(${CAP_SLANT})`}>
        <Path
          d="M20 0C20 -20 10 -37 -5 -38C-20 -39 -31 -31 -34 -18L-28 -16C-25 -22 -21 -24 -16 -22C-19 -15 -20 -8 -20 0Z"
          fill={cap.felt}
        />
        <Path
          d="M-16 -22C-12 -27 -7 -29 -1 -28"
          stroke={cap.fold}
          strokeWidth={1.8}
          strokeLinecap="round"
          fill="none"
        />
        <G fill={cap.fur} stroke={cap.furEdge} strokeWidth={0.8}>
          <Circle cx={-32} cy={-14} r={5.5} />
          <Path d="M-19 -5.5H19A5.5 5.5 0 0 1 19 5.5H-19A5.5 5.5 0 0 1 -19 -5.5Z" />
        </G>
      </G>
    </Svg>
  )
}

interface ShakenLetterProps {
  char: string
  x: number
  baseline: number
  scale: number
  fill: string
  shake: LetterShake
  radius: number
  clock: SharedValue<number>
  width: number
  height: number
  /** The letter wears the Christmas cap, which moves with it. */
  cap: boolean
}

/**
 * A letter that a landing moves: a view over the art, as a log is, because a
 * view can turn. It is in its place at the start and at the end of the clock,
 * so it needs no entrance marker.
 */
function ShakenLetter({
  char,
  x,
  baseline,
  scale,
  fill,
  shake,
  radius,
  clock,
  width,
  height,
  cap,
}: ShakenLetterProps) {
  const g = glyph(char)
  // One unit of room around the ink, so the edge of the letter stays smooth.
  const box = {
    x: x + g.left * scale - 1,
    y: baseline + g.top * scale - 1,
    width: (g.right - g.left) * scale + 2,
    height: (g.bottom - g.top) * scale + 2,
  }
  const tracks = useMemo(
    () => ({
      // The ground swings up and down, and a letter on it goes only up: it bounces.
      hop: LOG_DROP.shake.ground.map(
        (value) => (-Math.abs(value) * SHAKE.hop * shake.gain * radius * 100) / box.height,
      ),
      tilt: LOG_DROP.shake.ground.map((value) => value * shake.side * SHAKE.tilt * shake.gain),
      lean:
        shake.neighbour === null
          ? null
          : LOG_DROP.shake.letters[shake.neighbour].map((value) => value * SHAKE.lean),
    }),
    [shake, radius, box.height],
  )
  const shakeStyle = useAnimatedStyle(() => {
    const late = clock.value - shake.lag
    // The hit on the side of the letter has no lag: the log is at the letter.
    const lean = tracks.lean ? interpolate(clock.value, LOG_DROP.input, tracks.lean) : 0
    return {
      transform: [
        { translateY: `${interpolate(late, LOG_DROP.input, tracks.hop)}%` as const },
        { rotate: `${interpolate(late, LOG_DROP.input, tracks.tilt) + lean}deg` },
      ],
    }
  })

  return (
    <Motion.View
      style={[
        styles.piece,
        styles.onGround,
        {
          left: `${(box.x / width) * 100}%`,
          top: `${(box.y / height) * 100}%`,
          width: `${(box.width / width) * 100}%`,
          height: `${(box.height / height) * 100}%`,
        },
        shakeStyle,
      ]}
    >
      <Svg width="100%" height="100%" viewBox={`${box.x} ${box.y} ${box.width} ${box.height}`}>
        <Path d={g.d} fill={fill} transform={`translate(${x} ${baseline}) scale(${scale})`} />
      </Svg>
      {cap ? (
        <Motion.View
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ ...POP, delay: CAP_DELAY }}
          style={[
            styles.piece,
            styles.onGround,
            {
              left: `${((x + CAP_BOX.x * scale - box.x) / box.width) * 100}%`,
              top: `${((baseline + CAP_BOX.y * scale - box.y) / box.height) * 100}%`,
              width: `${((CAP_BOX.width * scale) / box.width) * 100}%`,
              height: `${((CAP_BOX.height * scale) / box.height) * 100}%`,
            },
          ]}
        >
          <ChristmasCap />
        </Motion.View>
      ) : null}
    </Motion.View>
  )
}

interface DustCloudProps {
  impact: Impact
  /** The cloud goes to the left or to the right of the log. */
  side: -1 | 1
  /** Where the log touches the ground, in the units of the art. */
  x: number
  y: number
  radius: number
  clock: SharedValue<number>
  width: number
  height: number
}

/**
 * The dust on one side of a log that lands. It is hidden at the start and at
 * the end of the clock, so it has no entrance marker: a page with no script
 * must not show it.
 */
function DustCloud({ impact, side, x, y, radius, clock, width, height }: DustCloudProps) {
  const ground = useGround()
  // A soft landing makes a small cloud.
  const size = radius * DUST_SIZE * (0.6 + 0.4 * impact.strength)
  const cloudHeight = (size * DUST_BOARD.height) / DUST_BOARD.width
  const start = x + side * DUST_START * radius
  const input = useMemo(() => {
    const end = Math.min(1, impact.at + DUST_LIFE / LOG_DROP.duration)
    return DUST_PATH.at.map((share) => impact.at + (end - impact.at) * share)
  }, [impact.at])
  const dustStyle = useAnimatedStyle(() => {
    const travel = interpolate(clock.value, input, DUST_PATH.travel, Extrapolation.CLAMP)
    return {
      opacity: interpolate(clock.value, input, DUST_PATH.opacity, Extrapolation.CLAMP),
      transform: [
        { translateX: `${side * travel * DUST_PATH.spread}%` as const },
        { translateY: `${-travel * DUST_PATH.rise}%` as const },
        { scale: interpolate(clock.value, input, DUST_PATH.scale, Extrapolation.CLAMP) },
      ],
    }
  })

  return (
    <Motion.View
      style={[
        styles.piece,
        side === 1 ? styles.dustRight : styles.dustLeft,
        {
          left: `${((side === 1 ? start : start - size) / width) * 100}%`,
          top: `${((y - cloudHeight) / height) * 100}%`,
          width: `${(size / width) * 100}%`,
          height: `${(cloudHeight / height) * 100}%`,
        },
        dustStyle,
      ]}
    >
      <Svg width="100%" height="100%" viewBox={`0 0 ${DUST_BOARD.width} ${DUST_BOARD.height}`}>
        {DUST_BLOBS.map(({ cx, cy, r }) => (
          <Circle
            key={cx}
            cx={side === 1 ? cx : DUST_BOARD.width - cx}
            cy={cy}
            r={r}
            fill={ground.dust}
          />
        ))}
      </Svg>
    </Motion.View>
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
  size: WordmarkSize
}

/**
 * The name of the org, large, standing on the ground: "Root Natıve" in Inter
 * Black as fixed paths. The two o's are the ends of logs, and the leaf of the
 * logo is the dot of the i, marked as your app. The tagline is the `<h1>`; this
 * is art with a label.
 *
 * The logs drop from the top of the page into the word. When the first one
 * hits the ground the sapling starts to grow, and `RootNetwork` grows the
 * roots at the same time. Each landing kicks up dust and shakes the letters
 * near the logs.
 */
export function Wordmark({ size }: WordmarkProps) {
  const theme = useTheme()
  const ground = useGround()
  const accent = useAccent()
  const { width, height, lines, leaf } = wordmarkGeometry(size)
  const paths = leafPaths(leaf.x, leaf.y, leaf.unit)
  const u = leaf.unit
  const small = size === 'small'
  // The sapling turns in autumn. The export has the green of the summer.
  const leafColours = useSeason() === 'autumn' ? ground.season.autumnLeaf : ground.leaf
  const christmas = useChristmas()
  const logs = logPlaces(lines)
  const logRadius = logs[0] && logs[1] ? (logs[1].cx - logs[0].cx) / 2 : 0
  /** The middle of the two logs, and where a log touches the ground. */
  const slot = logs[0] ? logs[0].cx + logRadius : 0
  const logFloor = logs[0] ? logs[0].cy + logs[0].ry : 0
  const clock = useAnimation(1, 'drop', { from: 0 })
  const animate = useAnimator()
  // A press on the logs plays the fall again: the logs, the dust and the shake
  // of the letters. The sapling and the roots stay, because they have grown.
  // A press does nothing while the logs are on their way down.
  const replay = () => {
    if (clock.value === 1) {
      clock.value = 0
      animate(clock, 1, 'drop')
    }
  }
  const boxRef = useRef<ViewInstance>(null)
  const onScreen = useOnScreen(boxRef)
  const reduceMotion = useShouldReduceMotion()
  const swaying = onScreen && !reduceMotion
  const midnight = useNewYearMidnight()
  const celebrate = useEffectEvent(() => {
    if (!reduceMotion) {
      replay()
    }
  })
  useEffect(() => {
    if (midnight) {
      celebrate()
    }
  }, [midnight])
  const saplingOrigin = `${(SAPLING_BOX.left / (SAPLING_BOX.left + SAPLING_BOX.right)) * 100}% 100%`
  const sapling = {
    x: leaf.x - SAPLING_BOX.left * u,
    y: leaf.y - SAPLING_BOX.top * u,
    width: (SAPLING_BOX.left + SAPLING_BOX.right) * u,
    height: SAPLING_BOX.top * u,
  }

  // Where the callout goes: it stands on the capitals left of the leaf and
  // grows upward, so it never covers a letter. The large one is in leaf
  // units. The small one is in design units, which are about one point on a
  // phone: in leaf units its arrow would be a few points long.
  const groundLine = lines[lines.length - 1]
  const capTop = groundLine ? groundLine.baseline - WORDMARK_CAP_HEIGHT * groundLine.scale : 0
  const label = small ? { x: leaf.x - 46, y: capTop - 8 } : { x: leaf.x - 124 * u, y: capTop - 10 }
  const arrow = small
    ? arrowPath(
        [label.x + 4, capTop - 34],
        [leaf.x - 20, capTop - 35],
        [leaf.x - 46 * u, leaf.y - 86 * u],
        5,
      )
    : arrowPath(
        [label.x + 8 * u, capTop - 30],
        [leaf.x - 84 * u, leaf.y - 112 * u],
        [leaf.x - 44 * u, leaf.y - 84 * u],
        9 * u,
      )

  return (
    <View style={[styles.box, { aspectRatio: width / height }, small && styles.smallAsLarge]}>
      {/* The art is an image for a screen reader, so the button that plays
          the fall again is beside it, not in it. */}
      <View ref={boxRef} role="img" accessibilityLabel="Root Native" style={styles.fill}>
        <Svg width="100%" height="100%" viewBox={`0 0 ${width} ${height}`}>
          {lines.map(({ text, scale, baseline, glyphs }) => (
            <G key={text} fill={ground.wordmark}>
              {glyphs.map(({ char, x }, index) =>
                char === 'o' || letterShake(glyphs, index, slot, logRadius) ? null : (
                  <Path
                    key={`${char}${index}`}
                    d={glyph(char).d}
                    transform={`translate(${x} ${baseline}) scale(${scale})`}
                  />
                ),
              )}
            </G>
          ))}
        </Svg>
        {lines.map(({ scale, baseline, glyphs }) =>
          glyphs.map(({ char, x }, index) => {
            const shake = char === 'o' ? null : letterShake(glyphs, index, slot, logRadius)
            return shake ? (
              <ShakenLetter
                key={`${char}${index}`}
                char={char}
                x={x}
                baseline={baseline}
                scale={scale}
                fill={ground.wordmark}
                shake={shake}
                radius={logRadius}
                clock={clock}
                width={width}
                height={height}
                cap={christmas && char === CAP_LETTER}
              />
            ) : null
          }),
        )}
        <Motion.View
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ ...GROW, delay: GROWTH_START }}
          style={[
            styles.piece,
            {
              left: `${(sapling.x / width) * 100}%`,
              top: `${(sapling.y / height) * 100}%`,
              width: `${(sapling.width / width) * 100}%`,
              height: `${(sapling.height / height) * 100}%`,
              transformOrigin: saplingOrigin,
            },
          ]}
        >
          {/* The sway is a layer of its own: the growth has the scale of the
              layer around it. It stops when the wordmark is off the screen. */}
          <Motion.View
            initial={{ rotate: 0 }}
            animate={{ rotate: swaying ? SAPLING_SWAY : 0 }}
            transition={swaying ? 'sway' : 'hover'}
            style={[styles.fill, { transformOrigin: saplingOrigin }]}
          >
            <Svg
              width="100%"
              height="100%"
              viewBox={`${sapling.x} ${sapling.y} ${sapling.width} ${sapling.height}`}
            >
              <Defs>
                <LinearGradient id="wordmark-leaf" x1="0" y1="1" x2="1" y2="0">
                  <Stop offset="0" stopColor={leafColours[0]} />
                  <Stop offset="1" stopColor={leafColours[1]} />
                </LinearGradient>
              </Defs>
              <Path
                d={paths.stem}
                stroke={ground.grass[2]}
                strokeWidth={8 * u}
                strokeLinecap="round"
                fill="none"
              />
              <Path d={paths.left} fill="url(#wordmark-leaf)" />
              <Path d={paths.right} fill="url(#wordmark-leaf)" />
            </Svg>
          </Motion.View>
        </Motion.View>
        <Motion.View
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ ...ENTRANCE, delay: CALLOUT_DELAY }}
          style={styles.callout}
        >
          <Svg width="100%" height="100%" viewBox={`0 0 ${width} ${height}`}>
            <G
              stroke={accent.text}
              strokeWidth={small ? 1.6 : 2.2}
              fill="none"
              strokeLinecap="round"
            >
              <Path d={arrow.line} />
              <Path d={arrow.head} strokeLinejoin="round" />
            </G>
          </Svg>
          {/* Text over the art, not SVG text, as in `RootNetwork`. The label
              ends at its point, so it grows to the left. */}
          <View
            style={[
              styles.anchor,
              { left: `${(label.x / width) * 100}%`, top: `${(label.y / height) * 100}%` },
            ]}
          >
            <View style={styles.label}>
              <Typography
                variant={small ? 'titleSmall' : 'titleMedium'}
                style={[styles.labelTitle, styles.end, { color: theme.colors.onBackground }]}
              >
                Your app
              </Typography>
              <Typography
                variant="bodySmall"
                style={[styles.end, { color: theme.colors.onSurfaceVariant }]}
              >
                grows on these roots
              </Typography>
            </View>
          </View>
        </Motion.View>
        {/* Behind the logs: the dust comes out from below a log. */}
        {LOG_DROP.impacts.flatMap((impact) =>
          ([-1, 1] as const).map((side) => (
            <DustCloud
              key={`${impact.at}${side}`}
              impact={impact}
              side={side}
              x={(logs[0]?.cx ?? 0) + impact.x * logRadius}
              y={logFloor}
              radius={logRadius}
              clock={clock}
              width={width}
              height={height}
            />
          )),
        )}
        {logs.map((place, index) => {
          const track = LOG_DROP.logs[index]
          return track ? (
            <FallingLog
              key={place.id}
              place={place}
              track={track}
              radius={logRadius}
              clock={clock}
              width={width}
              height={height}
            />
          ) : null
        })}
      </View>
      {logs[0] && logs[1] ? (
        <Pressable
          role="button"
          accessibilityLabel="Play the log drop again"
          onPress={replay}
          style={[
            styles.replay,
            {
              left: `${((logs[0].cx - logs[0].rx) / width) * 100}%`,
              top: `${((logs[0].cy - logs[0].ry) / height) * 100}%`,
              width: `${((logs[1].cx + logs[1].rx - (logs[0].cx - logs[0].rx)) / width) * 100}%`,
              height: `${((logs[0].ry * 2) / height) * 100}%`,
            },
          ]}
        />
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  box: {
    width: '100%',
  },
  smallAsLarge: {
    unstable_minWidth: { [breakpoints.medium]: smallAsLargeBox() },
  },
  piece: {
    position: 'absolute',
    pointerEvents: 'none',
  },
  fill: {
    flex: 1,
  },
  replay: {
    position: 'absolute',
  },
  onGround: {
    transformOrigin: '50% 100%',
  },
  dustLeft: {
    transformOrigin: '100% 100%',
  },
  dustRight: {
    transformOrigin: '0% 100%',
  },
  callout: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    pointerEvents: 'none',
  },
  anchor: {
    position: 'absolute',
    width: 0,
  },
  label: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 180,
  },
  labelTitle: {
    fontWeight: '800',
  },
  end: {
    textAlign: 'right',
  },
})
