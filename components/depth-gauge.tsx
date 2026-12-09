import { Typography } from '@rootnative/components'
import { Motion, useValueChange } from '@rootnative/inertia'
import {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useDerivedValue,
  type SharedValue,
} from '@rootnative/inertia/reanimated'
import { useMemo, useState } from 'react'
import { StyleSheet, View } from 'react-native'

import { useGround } from '../lib/accent'
import { MONO_FONT } from '../lib/typography'
import { PAGE_MAX_WIDTH, PAGE_PADDING } from './soil'

/** A part of the ground: where it starts, in points from the top of the page, and its name. */
export interface DepthZone {
  from: number
  name: string
}

/** The depth that the gauge shows at the end of the page, in metres. */
const MAX_DEPTH = 3

/**
 * The gauge in its two sizes: the length of the rail, the room it takes from
 * the edge of the screen, the distance to that edge, and the size of its text.
 * The small one fits in the padding of the page, beside the cards of a phone.
 * The large one keeps clear of a scroll bar. The marker is wider than the
 * rail, so `edge` is never less than half of `MARKER`: a marker that goes
 * past the screen makes the page scroll sideways.
 */
const SIZES = {
  small: { length: 150, room: 20, edge: 5, text: 9, tick: 3 },
  large: { length: 220, room: 28, edge: 20, text: 11, tick: 4 },
}
const TICKS = 11
const MARKER = 7

/** The gap between the gauge and the content beside it. */
const GAUGE_GAP = 7

/**
 * The room that the content beside the gauge needs on its right, more than
 * the padding of the page, for a page of this width. A screen wider than the
 * page box has a margin at each side, and the gauge needs less room or none.
 */
export function gaugeRoom(size: keyof typeof SIZES, pageWidth: number): number {
  const { room, edge } = SIZES[size]
  const margin = Math.max(0, (pageWidth - PAGE_MAX_WIDTH) / 2)
  return Math.max(0, room + edge + GAUGE_GAP - PAGE_PADDING - margin)
}

/** The room beside the small gauge. A phone or a tablet has no margin beside the page box. */
export const GAUGE_ROOM = gaugeRoom('small', 0)

/** The gauge fades in over this much scroll, in points, when the ground line is above it. */
const SHOW_TRAVEL = 80

interface DepthGaugeProps {
  scrollY: SharedValue<number>
  /** The end of the scroll. It is `Infinity` until the first scroll event. */
  maxScrollY: SharedValue<number>
  /** The parts of the ground from the top down. The first one starts at the ground line. */
  zones: DepthZone[]
  size: keyof typeof SIZES
}

/**
 * A ruler at the right edge of the screen that shows how deep the visitor is
 * in the ground: a marker that follows the scroll, the depth in metres, and
 * the name of the layer in the middle of the screen. Put it after the scroll
 * view of the page, not in it.
 *
 * It shows only when the ground line is above it, so it is always on the soil
 * and has the soil colours in each theme. It follows the scroll with no curve
 * of its own, so reduced motion changes nothing. It is built flat and then
 * turned: the rail and the text are easy to lay out in a row.
 *
 * The export has no gauge: it draws nothing until the page reports the ground
 * line, which only a browser does.
 */
export function DepthGauge({ scrollY, maxScrollY, zones, size }: DepthGaugeProps) {
  const ground = useGround()
  const [screen, setScreen] = useState(0)
  const { length, room, edge, text, tick } = SIZES[size]
  const groundLine = zones[0]?.from ?? 0
  const ready = groundLine > 0 && screen > 0
  const starts = useMemo(() => zones.map(({ from }) => from), [zones])
  // The gauge reads the middle of the screen.
  const middle = screen / 2

  const share = useDerivedValue(() => {
    const total = maxScrollY.value + middle - groundLine
    if (!ready || !(total > 0) || total === Infinity) {
      return 0
    }
    return Math.min(1, Math.max(0, (scrollY.value + middle - groundLine) / total))
  }, [ready, middle, groundLine])
  const tenths = useDerivedValue(() => Math.round(share.value * MAX_DEPTH * 10))
  const zone = useDerivedValue(() => {
    let index = 0
    for (let next = 1; next < starts.length; next++) {
      if ((starts[next] as number) <= scrollY.value + middle) {
        index = next
      }
    }
    return index
  }, [starts, middle])
  const [reading, setReading] = useState({ tenths: 0, zone: 0 })
  useValueChange(tenths, (value) => setReading((last) => ({ ...last, tenths: value })))
  useValueChange(zone, (value) => setReading((last) => ({ ...last, zone: value })))

  // The top of the turned gauge on the screen. The ground line must be above it.
  const top = (screen - length) / 2
  const shownStyle = useAnimatedStyle(() => {
    const from = groundLine - top
    return {
      opacity: ready
        ? interpolate(scrollY.value, [from, from + SHOW_TRAVEL], [0, 1], Extrapolation.CLAMP)
        : 0,
    }
  }, [ready, groundLine, top])
  const markerStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: share.value * length }],
  }))

  const line = { backgroundColor: ground.onSoilMuted }
  return (
    <View
      aria-hidden
      style={[styles.slot, { width: room, right: edge }]}
      onLayout={({ nativeEvent }) => setScreen(nativeEvent.layout.height)}
    >
      {ready ? (
        <Motion.View style={[styles.gauge, { width: length, height: room }, shownStyle]}>
          <View style={styles.rail}>
            <View style={[styles.line, line]} />
            <View style={styles.ticks}>
              {Array.from({ length: TICKS }, (_, index) => (
                <View
                  key={index}
                  style={[styles.tick, line, { height: index % 5 === 0 ? tick * 2 : tick }]}
                />
              ))}
            </View>
            <Motion.View style={[styles.marker, { backgroundColor: ground.link }, markerStyle]} />
          </View>
          <Typography
            variant="labelSmall"
            numberOfLines={1}
            style={[styles.reading, { color: ground.onSoil, fontSize: text, lineHeight: text + 3 }]}
          >
            {(reading.tenths / 10).toFixed(1)} m · {zones[reading.zone]?.name}
          </Typography>
        </Motion.View>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  slot: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    pointerEvents: 'none',
  },
  // After the turn, the top of this box is at the right of the screen and its
  // left end is at the top: the rail is at the edge and the text reads down.
  gauge: {
    transform: [{ rotate: '90deg' }],
  },
  rail: {
    height: MARKER + 2,
  },
  line: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    opacity: 0.7,
  },
  ticks: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    opacity: 0.7,
  },
  tick: {
    width: 1,
  },
  marker: {
    position: 'absolute',
    top: -MARKER / 2,
    left: -MARKER / 2,
    width: MARKER,
    height: MARKER,
  },
  reading: {
    fontFamily: MONO_FONT,
    letterSpacing: 1.5,
    fontWeight: '700',
  },
})
