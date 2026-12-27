import { Motion, useAnimation, useShouldReduceMotion } from '@rootnative/inertia'
import { useAnimatedProps, type SharedValue } from '@rootnative/inertia/reanimated'
import { useMemo, useRef, useState } from 'react'
import { StyleSheet, View, type ViewInstance } from 'react-native'
import Svg, { Circle, Path } from 'react-native-svg'

import { useGround } from '../lib/accent'
import { CRAWL, DASH_STEP, OWN_LAYER } from '../lib/motion'
import { useOnScreen } from '../lib/use-on-screen'
import { AnimatedPath, pathLength } from './root-network'

/** A burrow near the top or near the bottom of a band of soil, where no card is. */
type Lane = 'top' | 'bottom'

/**
 * An animal in a band of soil. A worm and a beetle cross the band in a
 * burrow, at `speed` points in a second, and start `start` of the way along
 * it. Ants walk in a line with no end. A grub stays `at` a share of the width
 * and moves in its place.
 */
export type SoilCreature =
  | { kind: 'worm' | 'beetle'; lane: Lane; speed: number; start: number; toLeft?: boolean }
  | { kind: 'ants'; lane: Lane; toLeft?: boolean }
  | { kind: 'grub'; lane: Lane; at: number }

/**
 * What lives where, as in real soil. Ants keep to the top, under the grass.
 * Most earthworms live in the topsoil. The subsoil has the grubs of beetles
 * and the few worms that dig deep. A ground beetle is in the deepest layer.
 */
export const SOIL_LIFE: { roots: SoilCreature[]; layers: SoilCreature[][] } = {
  roots: [{ kind: 'ants', lane: 'top' }],
  layers: [
    [
      { kind: 'worm', lane: 'top', speed: 16, start: 0.15 },
      { kind: 'worm', lane: 'bottom', speed: 11, start: 0.6, toLeft: true },
    ],
    [
      { kind: 'grub', lane: 'top', at: 0.22 },
      { kind: 'grub', lane: 'top', at: 0.71 },
      { kind: 'worm', lane: 'bottom', speed: 7, start: 0.35 },
    ],
    [
      { kind: 'grub', lane: 'top', at: 0.58 },
      { kind: 'beetle', lane: 'bottom', speed: 22, start: 0.4, toLeft: true },
    ],
  ],
}

/** A burrow is a wave: this long for one bend, in points. */
const BEND = 90

/** The strip around a burrow has this much room over and under its bends, for the width of an animal. */
const STRIP_ROOM = 6

/** A wave across the band at the height `y`, as a path of curves. `pathLength` reads only `M`, `C` and `L`. */
function burrow(width: number, y: number, bend: number, toLeft: boolean) {
  const bends = Math.max(1, Math.ceil(width / BEND))
  const step = (toLeft ? -1 : 1) * (width / bends)
  let x = toLeft ? width : 0
  let d = `M${x} ${y}`
  for (let index = 0; index < bends; index++) {
    const side = index % 2 === 0 ? -bend : bend
    d += ` C${(x + step / 3).toFixed(1)} ${y + side} ${(x + (step * 2) / 3).toFixed(1)} ${y + side} ${(x + step).toFixed(1)} ${y}`
    x += step
  }
  return d
}

/** One part of an animal that crawls: a dash on the burrow, this far behind the head. */
interface Part {
  length: number
  behind: number
  width: number
  colour: string
}

interface DashProps {
  d: string
  part: Part
  /** The length of the burrow and of the animal, in points. */
  burrowLength: number
  body: number
  /** Where the animal is: 0 before the burrow, 1 after it. */
  progress: SharedValue<number>
  start: number
}

/**
 * A dash that slides along the burrow. The gap of the pattern is longer than
 * the burrow and the animal, so the path shows one dash and no more.
 */
function Dash({ d, part, burrowLength, body, progress, start }: DashProps) {
  const animatedProps = useAnimatedProps(() => {
    const head = ((progress.value + start) % 1) * (burrowLength + body)
    return {
      strokeDashoffset: -Math.round((head - part.behind - part.length) / DASH_STEP) * DASH_STEP,
    }
  })
  return (
    <AnimatedPath
      d={d}
      stroke={part.colour}
      strokeWidth={part.width}
      strokeLinecap="round"
      fill="none"
      strokeDasharray={[part.length, burrowLength + body * 2]}
      animatedProps={animatedProps}
    />
  )
}

interface MoverProps {
  width: number
  y: number
  bend: number
  /** The band is on the screen and the visitor accepts motion. */
  moving: boolean
  /** The visitor asked for less motion: the animal is in the burrow and stands still. */
  still: boolean
}

/** A worm or a beetle on its way across the band. */
function Crawler({
  creature,
  width,
  y,
  bend,
  moving,
  still,
}: MoverProps & { creature: Extract<SoilCreature, { kind: 'worm' | 'beetle' }> }) {
  const { life } = useGround()
  const parts: Part[] =
    creature.kind === 'worm'
      ? [
          { length: 46, behind: 0, width: 6, colour: life.worm },
          { length: 9, behind: 11, width: 6.6, colour: life.wormBand },
        ]
      : [
          { length: 11, behind: 5.5, width: 9, colour: life.beetle },
          { length: 0.1, behind: 0, width: 6, colour: life.beetleHead },
        ]
  const body = Math.max(...parts.map(({ length, behind }) => length + behind))
  const d = useMemo(
    () => burrow(width, y, bend, creature.toLeft ?? false),
    [width, y, bend, creature.toLeft],
  )
  const burrowLength = useMemo(() => pathLength(d), [d])
  const transition = useMemo(
    () => ({ ...CRAWL, duration: ((burrowLength + body) / creature.speed) * 1000 }),
    [burrowLength, body, creature.speed],
  )
  // Off the screen the clock goes back to 0, so the next run is a full one.
  const progress = useAnimation(still ? 0.3 : moving ? 1 : 0, moving ? transition : 'hover', {
    from: 0,
  })

  return (
    <>
      {parts.map((part) => (
        <Dash
          key={part.colour}
          d={d}
          part={part}
          burrowLength={burrowLength}
          body={body}
          progress={progress}
          start={creature.start}
        />
      ))}
    </>
  )
}

/** One ant: three dots. Then the gap to the next ant. With round ends, a dash of almost no length is a dot. */
const ANT = [0.1, 3.8, 0.1, 3.8, 0.1]
const ANT_GAP = 46
const ANT_STEP = ANT.reduce((sum, value) => sum + value, 0) + ANT_GAP
/** How many steps of the pattern the line walks in one run of the `crawl` clock. */
const ANT_STEPS = 6

/** A line of ants along the band. The pattern moves by whole steps, so the loop has no jump. */
function Ants({
  creature,
  width,
  y,
  bend,
  moving,
}: MoverProps & { creature: Extract<SoilCreature, { kind: 'ants' }> }) {
  const { life } = useGround()
  const d = useMemo(
    () => burrow(width, y, bend, creature.toLeft ?? false),
    [width, y, bend, creature.toLeft],
  )
  const walk = useAnimation(moving ? 1 : 0, moving ? 'crawl' : 'hover', { from: 0 })
  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: -Math.round((walk.value * ANT_STEP * ANT_STEPS) / DASH_STEP) * DASH_STEP,
  }))
  return (
    <AnimatedPath
      d={d}
      stroke={life.ant}
      strokeWidth={3.2}
      strokeLinecap="round"
      fill="none"
      strokeDasharray={[...ANT, ANT_GAP]}
      animatedProps={animatedProps}
    />
  )
}

const GRUB_SIZE = 24
/** How far a grub turns to each side as it moves in its place, in degrees. */
const GRUB_TURN = 12

/** The grub of a beetle: a fat white C with a brown head. */
function Grub({ left, y, moving }: { left: number; y: number; moving: boolean }) {
  const { life } = useGround()
  return (
    <Motion.View
      initial={{ rotate: -GRUB_TURN }}
      animate={{ rotate: moving ? GRUB_TURN : -GRUB_TURN }}
      transition={moving ? 'sway' : 'hover'}
      style={[styles.grub, { left: left - GRUB_SIZE / 2, top: y - GRUB_SIZE / 2 }]}
    >
      <Svg width="100%" height="100%" viewBox="0 0 24 24">
        <Path
          d="M17 6.5 A7 7 0 1 0 17.5 17"
          stroke={life.grub}
          strokeWidth={6}
          strokeLinecap="round"
          fill="none"
        />
        <Circle cx={17.4} cy={6.2} r={2.6} fill={life.grubHead} />
      </Svg>
    </Motion.View>
  )
}

interface SoilLifeProps {
  creatures: SoilCreature[]
  /** How far each burrow is from its edge of the band, in points, and how far it bends. */
  lanes: { top: number; bottom: number; bend: number }
}

/**
 * The animals of one band of soil, behind its content. Put it in the band,
 * before the content.
 *
 * The export has no animals: this draws when the band reports its size, which
 * only a browser does. Each animal moves in a loop with no end, so each one
 * stops when the band is off the screen. For reduced motion each one stands
 * still in its burrow.
 */
export function SoilLife({ creatures, lanes }: SoilLifeProps) {
  const ref = useRef<ViewInstance>(null)
  const onScreen = useOnScreen(ref)
  const still = useShouldReduceMotion()
  const moving = onScreen && !still
  const [box, setBox] = useState({ width: 0, height: 0 })
  const laneY = (lane: Lane) => (lane === 'top' ? lanes.top : box.height - lanes.bottom)
  // Each burrow has a small drawing of its own, so a step of its animal paints only that.
  const strip = (lanes.bend + STRIP_ROOM) * 2
  const mover = { width: box.width, y: strip / 2, bend: lanes.bend, moving, still }

  return (
    <View
      ref={ref}
      aria-hidden
      style={styles.band}
      onLayout={({ nativeEvent }) =>
        setBox({ width: nativeEvent.layout.width, height: nativeEvent.layout.height })
      }
    >
      {box.width > 0
        ? creatures.map((creature, index) =>
            creature.kind === 'grub' ? (
              <Grub
                key={index}
                left={creature.at * box.width}
                y={laneY(creature.lane)}
                moving={moving}
              />
            ) : (
              <View
                key={index}
                style={[styles.strip, { top: laneY(creature.lane) - strip / 2, height: strip }]}
              >
                <Svg width="100%" height="100%">
                  {creature.kind === 'ants' ? (
                    <Ants creature={creature} {...mover} />
                  ) : (
                    <Crawler creature={creature} {...mover} />
                  )}
                </Svg>
              </View>
            ),
          )
        : null}
    </View>
  )
}

const styles = StyleSheet.create({
  band: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    overflow: 'hidden',
    pointerEvents: 'none',
  },
  strip: {
    ...OWN_LAYER,
    position: 'absolute',
    left: 0,
    right: 0,
  },
  grub: {
    ...OWN_LAYER,
    position: 'absolute',
    width: GRUB_SIZE,
    height: GRUB_SIZE,
  },
})
