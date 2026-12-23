import { breakpoints } from '@rootnative/core'
import { Motion, useAnimation, useShouldReduceMotion } from '@rootnative/inertia'
import {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  type SharedValue,
} from '@rootnative/inertia/reanimated'
import { useRef, useState } from 'react'
import { StyleSheet, View, type ViewInstance } from 'react-native'
import Svg, { Circle, G, Path } from 'react-native-svg'

import { useGround } from '../lib/accent'
import { useNewYear, useNewYearMidnight, useSeason } from '../lib/day-mode'
import { GROWTH_START, POP, STAGGER_INTERVAL } from '../lib/motion'
import { useOnScreen } from '../lib/use-on-screen'
import {
  WORDMARK_CAP_HEIGHT,
  WORDMARK_GLYPHS,
  WORDMARK_TRACKING,
  WORDMARK_X_HEIGHT,
} from '../lib/wordmark'
import { wordmarkGeometry, type WordmarkSize } from './wordmark'

interface BurstSpot {
  /** The middle of the burst, in percent of the sky. */
  x: number
  y: number
  /** The width, in points. */
  size: number
}

/**
 * Where the bursts are, from each width of the sky up. The text wraps in a
 * different place at each width, so each range has its own spots in the empty
 * parts of the sky, and a size that stays clear of the text and the buttons.
 */
const SPOTS: { from: number; bursts: BurstSpot[] }[] = [
  {
    from: 0,
    bursts: [
      { x: 92, y: 43, size: 58 },
      { x: 8, y: 88, size: 48 },
      { x: 93, y: 76, size: 52 },
      { x: 9, y: 15, size: 60 },
      { x: 90, y: 86, size: 48 },
    ],
  },
  {
    from: 360,
    bursts: [
      { x: 90, y: 26, size: 80 },
      { x: 8, y: 87, size: 56 },
      { x: 89, y: 43, size: 84 },
      { x: 94, y: 75, size: 42 },
      { x: 86, y: 85, size: 84 },
    ],
  },
  {
    from: 392,
    bursts: [
      { x: 77, y: 83.5, size: 84 },
      { x: 9, y: 86, size: 68 },
      { x: 92, y: 45, size: 48 },
      { x: 7, y: 16, size: 52 },
      { x: 92, y: 72, size: 62 },
    ],
  },
  {
    from: breakpoints.medium,
    bursts: [
      { x: 88, y: 45, size: 130 },
      { x: 14, y: 85.5, size: 64 },
      { x: 60, y: 74, size: 88 },
      { x: 62, y: 47.4, size: 100 },
      { x: 86, y: 75, size: 130 },
    ],
  },
  {
    from: breakpoints.expanded,
    bursts: [
      { x: 31, y: 57, size: 170 },
      { x: 86, y: 81, size: 110 },
      { x: 10, y: 65, size: 150 },
      { x: 51, y: 61, size: 145 },
      { x: 25, y: 77, size: 150 },
    ],
  },
  {
    from: 1280,
    bursts: [
      { x: 33, y: 73, size: 200 },
      { x: 89, y: 23, size: 150 },
      { x: 10, y: 63, size: 150 },
      { x: 46, y: 52, size: 160 },
      { x: 90, y: 66, size: 190 },
    ],
  },
]

type Colour = 0 | 1 | 2

interface BurstTime {
  /** The index of its place in `bursts`. */
  spot: number
  start: number
  /** The outer and the inner colour, by index. */
  colours: readonly [Colour, Colour]
}

/** The show: the bursts start one after the other, so the sky never flashes. */
const SHOW: BurstTime[] = [
  { spot: 0, start: 0, colours: [1, 0] },
  { spot: 1, start: 0.2, colours: [0, 1] },
  { spot: 2, start: 0.4, colours: [2, 1] },
  { spot: 3, start: 0.6, colours: [0, 2] },
  { spot: 4, start: 0.8, colours: [1, 2] },
]
/** From midnight a second burst starts between each two, half a clock away from the first one in its place. */
const MIDNIGHT_SHOW: BurstTime[] = [
  ...SHOW,
  ...SHOW.map(({ spot, start, colours: [outer, inner] }): BurstTime => ({
    spot,
    start: (start + 0.5) % 1,
    colours: [inner, outer],
  })),
]

function burstSpots(width: number): BurstSpot[] {
  return SPOTS.filter(({ from }) => width >= from).pop()?.bursts ?? []
}

/** The life of a burst, as shares of the clock: the rocket climbs, the burst opens fast, then it sinks and fades. */
const LIFE = {
  climb: [0, 0.12],
  climbFade: [0, 0.02, 0.1, 0.12],
  open: [0.12, 0.17, 0.24, 0.4],
  scale: [0.08, 0.7, 0.94, 1],
  fade: [0.12, 0.13, 0.24, 0.4],
}
/** How far a rocket climbs, and how far a burst sinks as it fades, in shares of its size. */
const CLIMB = 1.1
const SINK = 0.08

/** The sparks on a board of 100 by 100, around its middle: a ring of long ones, and a ring of short ones between them. */
const SPARKS = 14
function sparkPath(from: number, to: number, turn: number) {
  let d = ''
  for (let index = 0; index < SPARKS; index++) {
    const angle = ((index + turn) / SPARKS) * Math.PI * 2
    const at = (r: number) =>
      `${(Math.cos(angle) * r).toFixed(1)} ${(Math.sin(angle) * r).toFixed(1)}`
    d += `M${at(from)}L${at(to)}`
  }
  return d
}
const OUTER = sparkPath(26, 41, 0)
const INNER = sparkPath(12, 24, 0.5)
const TIPS = Array.from({ length: SPARKS }, (_, index) => {
  const angle = (index / SPARKS) * Math.PI * 2
  return { cx: Math.cos(angle) * 47, cy: Math.sin(angle) * 47 }
})

interface BurstProps {
  burst: BurstTime
  spot: BurstSpot
  clock: SharedValue<number>
}

/** One rocket and its burst. */
function Burst({ burst, spot, clock }: BurstProps) {
  const { fireworks } = useGround()
  const [outer, inner] = burst.colours
  const { start } = burst
  const { size } = spot
  const burstStyle = useAnimatedStyle(() => {
    const t = (clock.value + 1 - start) % 1
    return {
      opacity: interpolate(t, LIFE.fade, [0, 1, 0.9, 0], Extrapolation.CLAMP),
      transform: [
        {
          translateY: interpolate(t, LIFE.open, [0, 0, 0.3, 1], Extrapolation.CLAMP) * SINK * size,
        },
        { scale: interpolate(t, LIFE.open, LIFE.scale, Extrapolation.CLAMP) },
      ],
    }
  })
  const rocketStyle = useAnimatedStyle(() => {
    const t = (clock.value + 1 - start) % 1
    return {
      opacity: interpolate(t, LIFE.climbFade, [0, 1, 1, 0], Extrapolation.CLAMP),
      transform: [
        { translateY: interpolate(t, LIFE.climb, [CLIMB * size, 0], Extrapolation.CLAMP) },
      ],
    }
  })

  return (
    <View
      style={[
        styles.burst,
        {
          left: `${spot.x}%`,
          top: `${spot.y}%`,
          width: size,
          height: size,
          marginLeft: -size / 2,
          marginTop: -size / 2,
        },
      ]}
    >
      <Motion.View style={[styles.rocket, { backgroundColor: fireworks[outer] }, rocketStyle]} />
      <Motion.View style={[styles.fill, burstStyle]}>
        <Svg width="100%" height="100%" viewBox="-50 -50 100 100">
          <G strokeWidth={1.8} strokeLinecap="round" fill="none">
            <Path d={OUTER} stroke={fireworks[outer]} />
            <Path d={INNER} stroke={fireworks[inner]} />
          </G>
          {TIPS.map(({ cx, cy }) => (
            <Circle key={`${cx}${cy}`} cx={cx} cy={cy} r={1.6} fill={fireworks[inner]} />
          ))}
        </Svg>
      </Motion.View>
    </View>
  )
}

/**
 * The fireworks of the new year, behind the top of the home page. Put them in
 * the box of `SeasonSky`. The export has none. They are a loop with no end, so
 * they run only while the sky is on the screen, and reduced motion has none.
 */
export function Fireworks() {
  const year = useNewYear()
  const reduceMotion = useShouldReduceMotion()
  return year === null || reduceMotion ? null : <FireworksShow />
}

function FireworksShow() {
  const ref = useRef<ViewInstance>(null)
  const onScreen = useOnScreen(ref)
  const clock = useAnimation(onScreen ? 1 : 0, onScreen ? 'fireworks' : 'hover', { from: 0 })
  const [width, setWidth] = useState(0)
  const spots = burstSpots(width)
  const show = useNewYearMidnight() ? MIDNIGHT_SHOW : SHOW

  return (
    <View
      ref={ref}
      aria-hidden
      style={styles.sky}
      onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
    >
      {onScreen && width > 0
        ? show.map((burst) => {
            const spot = spots[burst.spot]
            return spot ? <Burst key={burst.start} burst={burst} spot={spot} clock={clock} /> : null
          })
        : null}
    </View>
  )
}

/**
 * The year, in the design units of the wordmark: the scale of the digits and
 * their right edge. The large one stands on the ground, below the sun. On a
 * phone the letters take the full width, so the small one stands on the e, on
 * a bank of snow of its own in winter.
 */
const YEAR: Record<WordmarkSize, { scale: number; right: number }> = {
  small: { scale: 0.2, right: 350 },
  large: { scale: 0.62, right: 1088 },
}

/** The bank of snow of the small year, on a board of 60 by 6. It goes a little below the top of the letters. */
const BANK = { width: 60, height: 6, sink: 3.5 }
const BANK_PATH = 'M0 6C2 3 7 2.6 12 2.2C22 0.8 30 2.4 38 1.4C48 0.4 57 2.4 60 6Z'

/** The first digit comes when the letters are almost still. */
const YEAR_DELAY = GROWTH_START + 700

/** The new year beside the wordmark. Put it after the wordmark, in a box of the same size. */
export function NewYear({ size }: { size: WordmarkSize }) {
  const ground = useGround()
  const year = useNewYear()
  const winter = useSeason() === 'winter'
  // A new key at midnight makes the digits pop again, after the logs land.
  const midnight = useNewYearMidnight()
  const { width, height, lines } = wordmarkGeometry(size)
  const line = lines[0]
  if (year === null || !line) {
    return null
  }

  const { scale, right } = YEAR[size]
  const bank = size === 'small' && winter
  const floor =
    line.baseline -
    (size === 'small' ? WORDMARK_X_HEIGHT * line.scale : 0) -
    (bank ? BANK.height - BANK.sink - 1 : 0)
  const top = floor - (WORDMARK_CAP_HEIGHT + 2) * scale
  const digits = [...String(year)].flatMap((char) => {
    const glyph = WORDMARK_GLYPHS[char]
    return glyph ? [glyph] : []
  })
  const step = (index: number) =>
    digits
      .slice(0, index)
      .reduce((sum, { advance }) => sum + (advance + WORDMARK_TRACKING) * scale, 0)
  const left = right - step(digits.length)

  return (
    <View aria-hidden style={styles.year}>
      {digits.map((glyph, index) => (
        <Motion.View
          key={`${index}${midnight}`}
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ ...POP, delay: YEAR_DELAY + index * STAGGER_INTERVAL }}
          style={[
            styles.digit,
            {
              left: `${((left + step(index)) / width) * 100}%`,
              top: `${(top / height) * 100}%`,
              width: `${((glyph.advance * scale) / width) * 100}%`,
              height: `${(((WORDMARK_CAP_HEIGHT + 4) * scale) / height) * 100}%`,
            },
          ]}
        >
          <Svg
            width="100%"
            height="100%"
            viewBox={`0 ${-WORDMARK_CAP_HEIGHT - 2} ${glyph.advance} ${WORDMARK_CAP_HEIGHT + 4}`}
          >
            <Path d={glyph.d} fill={ground.year} />
          </Svg>
        </Motion.View>
      ))}
      {bank ? (
        <Motion.View
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition="entrance"
          style={[
            styles.digit,
            {
              left: `${(((left + right - BANK.width) / 2 - 0.5) / width) * 100}%`,
              top: `${((floor - 1.5) / height) * 100}%`,
              width: `${(BANK.width / width) * 100}%`,
              height: `${(BANK.height / height) * 100}%`,
            },
          ]}
        >
          <Svg width="100%" height="100%" viewBox={`0 0 ${BANK.width} ${BANK.height}`}>
            <Path d={BANK_PATH} fill={ground.season.snowCover} />
          </Svg>
        </Motion.View>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  sky: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    overflow: 'hidden',
    pointerEvents: 'none',
  },
  burst: {
    position: 'absolute',
  },
  fill: {
    flex: 1,
  },
  rocket: {
    position: 'absolute',
    left: '50%',
    top: '50%',
    width: 3,
    height: 14,
    marginLeft: -1.5,
    borderRadius: 2,
  },
  year: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    pointerEvents: 'none',
  },
  digit: {
    position: 'absolute',
    transformOrigin: '50% 100%',
  },
})
