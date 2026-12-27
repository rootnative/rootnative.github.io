import { Motion, useAnimation, useShouldReduceMotion } from '@rootnative/inertia'
import { interpolate, useAnimatedStyle, type SharedValue } from '@rootnative/inertia/reanimated'
import { useRef, useState } from 'react'
import { StyleSheet, View, type ViewInstance } from 'react-native'
import Svg, { Circle, Path } from 'react-native-svg'

import { useGround } from '../lib/accent'
import { useSeason } from '../lib/day-mode'
import type { Season } from '../lib/daylight'
import { OWN_LAYER } from '../lib/motion'
import { useOnScreen } from '../lib/use-on-screen'

/** What falls in a season. The summer has a clear sky. */
type Fall = 'snow' | 'leaf' | 'petal'

const FALLS: Record<Season, Fall | null> = {
  winter: 'snow',
  spring: 'petal',
  summer: null,
  autumn: 'leaf',
}

/**
 * How many pieces fall on a screen as wide as `FULL_WIDTH`, how large one is
 * in points, how far the wind moves it to each side, and how far it turns on
 * its way down, in degrees. A narrow screen gets fewer, and never less than half.
 */
const PIECES: Record<Fall, { count: number; size: number; sway: number; turn: number }> = {
  snow: { count: 34, size: 6, sway: 14, turn: 120 },
  leaf: { count: 12, size: 11, sway: 46, turn: 540 },
  petal: { count: 12, size: 7, sway: 34, turn: 360 },
}
const FULL_WIDTH = 1280

/**
 * A snowflake is from 1 to `SNOW_SPREAD` times the size of the smallest one,
 * and most are small. One of `SNOW_NEAR` times or more is near: it has
 * branches, and it falls two times in the time of one. The line of each flake
 * is `SNOW_LINE` points wide.
 */
const SNOW_SPREAD = 4
const SNOW_NEAR = 2.2
const SNOW_LINE = 1.4

/** A number from 0 to 1 for an index, with no pattern to see: the same on each visit. */
function scatter(index: number, salt: number) {
  const value = Math.sin(index * 12.9898 + salt * 78.233) * 43758.5453
  return value - Math.floor(value)
}

/** A snowflake on a board of 24 by 24: six arms, and two short branches on each arm of a near one. */
const FLAKE_BOARD = 24
function flakePath(branches: boolean) {
  const middle = FLAKE_BOARD / 2
  const point = (angle: number, length: number, from = { x: middle, y: middle }) => ({
    x: from.x + Math.cos(angle) * length,
    y: from.y + Math.sin(angle) * length,
  })
  const at = ({ x, y }: { x: number; y: number }) => `${x.toFixed(1)} ${y.toFixed(1)}`
  let d = ''
  for (let arm = 0; arm < 6; arm++) {
    const angle = (arm * Math.PI) / 3
    d += `M${at(point(angle, 0))}L${at(point(angle, 10))}`
    if (branches) {
      const fork = point(angle, 6)
      d += `M${at(point(angle + Math.PI / 3, 3.6, fork))}L${at(fork)}L${at(point(angle - Math.PI / 3, 3.6, fork))}`
    }
  }
  return d
}
const FLAKES = { near: flakePath(true), far: flakePath(false) }

/** The life of one piece on its way down: it fades in below the top and out above the ground. */
const FADE = { at: [0, 0.08, 0.9, 1], opacity: [0, 1, 1, 0] }
/** The wind: to one side, back, to the other side, back. */
const WIND = { at: [0, 0.25, 0.5, 0.75, 1], side: [0, 1, 0, -1, 0] }

interface PieceProps {
  fall: Fall
  index: number
  /** The clock of the fall, from 0 to 1, again and again. */
  clock: SharedValue<number>
  /** The height of the sky, in points. */
  height: number
}

/**
 * One flake, leaf or petal. Each has a place, a start on the clock and a size
 * of its own, from its index.
 */
function Piece({ fall, index, clock, height }: PieceProps) {
  const ground = useGround()
  const { size, sway, turn } = PIECES[fall]
  const left = (index * 37 + 11) % 100
  const phase = ((index * 61) % 100) / 100
  // The square puts most of the flakes at the small end.
  const snowScale = 1 + scatter(index, 1) ** 2 * (SNOW_SPREAD - 1)
  // Each third leaf or petal is near: larger, and two falls in the time of one.
  const near = fall === 'snow' ? snowScale >= SNOW_NEAR : index % 3 === 0
  const speed = near ? 2 : 1
  const scale = fall === 'snow' ? snowScale : near ? 1.4 : 0.7 + ((index * 13) % 5) / 10
  const direction = index % 2 === 0 ? 1 : -1
  const colour =
    fall === 'snow'
      ? ground.snow
      : fall === 'petal'
        ? ground.petal
        : ground.season.leaves[index % ground.season.leaves.length]

  const fallStyle = useAnimatedStyle(() => {
    const t = (clock.value * speed + phase) % 1
    return {
      opacity: interpolate(t, FADE.at, FADE.opacity),
      transform: [
        { translateX: interpolate(t, WIND.at, WIND.side) * sway * direction },
        { translateY: t * height },
        { rotate: `${t * turn * direction}deg` },
      ],
    }
  })

  return (
    <Motion.View
      style={[
        styles.piece,
        fall === 'snow'
          ? { left: `${left}%`, width: size * scale, height: size * scale }
          : [
              styles.blade,
              {
                left: `${left}%`,
                width: size * scale,
                height: size * scale * 0.6,
                backgroundColor: colour,
              },
            ],
        fallStyle,
      ]}
    >
      {fall === 'snow' ? (
        <Svg width="100%" height="100%" viewBox={`0 0 ${FLAKE_BOARD} ${FLAKE_BOARD}`}>
          {/* A far flake is a few points wide: with no branches it keeps its shape. */}
          <Path
            d={near ? FLAKES.near : FLAKES.far}
            stroke={colour}
            strokeWidth={(FLAKE_BOARD * SNOW_LINE) / (size * scale)}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </Svg>
      ) : null}
    </Motion.View>
  )
}

/**
 * The sky of the season, behind the top of the home page: snow in winter,
 * petals in spring, leaves in autumn. Put it first in a box that ends on the
 * ground line.
 *
 * The export has the summer, so this draws nothing on the server and needs no
 * entrance marker. The fall is a loop with no end: it runs only while the sky
 * is on the screen, and it stands still for reduced motion.
 */
export function SeasonSky() {
  const fall = FALLS[useSeason()]
  const ref = useRef<ViewInstance>(null)
  const onScreen = useOnScreen(ref)
  const reduceMotion = useShouldReduceMotion()
  const falling = onScreen && !reduceMotion
  const clock = useAnimation(falling ? 1 : 0, falling ? 'fall' : 'hover', { from: 0 })
  const [box, setBox] = useState({ width: 0, height: 0 })
  const count = fall
    ? Math.round(PIECES[fall].count * Math.min(1, Math.max(0.5, box.width / FULL_WIDTH)))
    : 0

  return (
    <View
      ref={ref}
      aria-hidden
      style={styles.sky}
      onLayout={({ nativeEvent }) =>
        setBox({ width: nativeEvent.layout.width, height: nativeEvent.layout.height })
      }
    >
      {fall && box.height > 0
        ? Array.from({ length: count }, (_, index) => (
            <Piece
              key={`${fall}${index}`}
              fall={fall}
              index={index}
              clock={clock}
              height={box.height}
            />
          ))
        : null}
    </View>
  )
}

/** The snow on the ground: a strip with a soft top edge, on a board of 1280 by 14. */
function snowPath() {
  let d = 'M0 14 L0 7'
  for (let x = 0; x <= 1280; x += 32) {
    const y = 6 + Math.sin(x / 70) * 2.5 + Math.sin(x / 23) * 1.5
    d += ` L${x} ${y.toFixed(1)}`
  }
  return `${d} L1280 14 Z`
}

/** Where the leaves and the flowers are on the ground, in percent of the width, and how each one is turned. */
const GROUND_SPOTS = [3, 9, 17, 24, 33, 41, 48, 57, 66, 72, 81, 88, 95].map((left, index) => ({
  left,
  turn: ((index * 47) % 120) - 60,
}))

/**
 * The season on the ground line: a cover of snow in winter, flowers in
 * spring, fallen leaves in autumn. Put it after the grass, in the same box.
 * It comes in with a fade, because it mounts after the page hydrates.
 */
export function SeasonGround() {
  const ground = useGround()
  const season = useSeason()
  if (season === 'summer') {
    return null
  }

  return (
    <Motion.View
      aria-hidden
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition="entrance"
      style={styles.ground}
    >
      {season === 'winter' ? (
        <Svg width="100%" height="100%" viewBox="0 0 1280 14" preserveAspectRatio="none">
          <Path d={snowPath()} fill={ground.season.snowCover} />
        </Svg>
      ) : (
        GROUND_SPOTS.map(({ left, turn }, index) =>
          season === 'autumn' ? (
            <View
              key={left}
              style={[
                styles.fallen,
                styles.blade,
                {
                  left: `${left}%`,
                  backgroundColor: ground.season.leaves[index % ground.season.leaves.length],
                  transform: [{ rotate: `${turn}deg` }],
                },
              ]}
            />
          ) : (
            <View key={left} style={[styles.flower, { left: `${left}%` }]}>
              <Svg width="100%" height="100%" viewBox="0 0 12 12">
                {[
                  [6, 2.6],
                  [9.4, 6],
                  [6, 9.4],
                  [2.6, 6],
                ].map(([cx, cy]) => (
                  <Circle
                    key={`${cx}${cy}`}
                    cx={cx}
                    cy={cy}
                    r={2.6}
                    fill={ground.season.flowers[index % ground.season.flowers.length]}
                  />
                ))}
                <Circle cx={6} cy={6} r={1.8} fill={ground.season.flowerMiddle} />
              </Svg>
            </View>
          ),
        )
      )}
    </Motion.View>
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
  piece: {
    ...OWN_LAYER,
    position: 'absolute',
    top: 0,
  },
  // Two round corners and two sharp ones: the shape of a small leaf.
  blade: {
    borderTopLeftRadius: 10,
    borderBottomRightRadius: 10,
    borderTopRightRadius: 1,
    borderBottomLeftRadius: 1,
  },
  ground: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: -8,
    height: 14,
    pointerEvents: 'none',
  },
  fallen: {
    position: 'absolute',
    top: 3,
    width: 11,
    height: 7,
  },
  flower: {
    position: 'absolute',
    top: -2,
    width: 12,
    height: 12,
  },
})
