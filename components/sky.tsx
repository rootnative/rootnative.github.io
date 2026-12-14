import { breakpoints, useThemeMode } from '@rootnative/core'
import { Motion } from '@rootnative/inertia'
import { useState } from 'react'
import { StyleSheet, View, type ViewStyle } from 'react-native'
import Svg, { Circle } from 'react-native-svg'

import { useGround } from '../lib/accent'
import { POP, STAGGER_INTERVAL } from '../lib/motion'
import { wordmarkGeometry, type WordmarkSize } from './wordmark'

/**
 * The wheel that carries the sun and the moon, in the design units of the
 * wordmark: where its middle is (`x`, and `lift` above the ground line), how
 * far a body is from the middle, and the radius of the sun and of its glow.
 *
 * The lower body must stay under the ground line, so `radius - lift` is at
 * least `glow`. On a phone the letters take the full width, so the middle is
 * above the ground and the sun stands above the e.
 *
 * The wheel goes a little past the right edge of the wordmark, and no more
 * than the padding of the page: a body must not make the page scroll sideways.
 */
const WHEEL: Record<
  WordmarkSize,
  { x: number; lift: number; radius: number; sun: number; glow: number }
> = {
  small: { x: 322, lift: 26, radius: 40, sun: 8, glow: 12 },
  large: { x: 986, lift: 0, radius: 110, sun: 30, glow: 44 },
}

/** The moon is a little smaller than the sun. The bite makes it a crescent. */
const MOON = { size: 0.85, bite: { x: 0.38, y: -0.22, size: 0.86 } }

/**
 * The stars, in the same units: above the letters, and away from the "Your
 * app" label. A phone has room for three.
 */
const STARS: Record<WordmarkSize, { x: number; y: number; r: number }[]> = {
  small: [
    { x: 10, y: 34, r: 1.2 },
    { x: 298, y: 12, r: 1.4 },
    { x: 344, y: 30, r: 1 },
  ],
  large: [
    { x: 36, y: 44, r: 2.6 },
    { x: 172, y: 18, r: 2 },
    { x: 296, y: 52, r: 3 },
    { x: 818, y: 30, r: 2.4 },
    { x: 902, y: 66, r: 1.8 },
    { x: 1066, y: 24, r: 3 },
    { x: 1104, y: 112, r: 2 },
  ],
}

/** The first star waits until the moon is most of the way up. */
const FIRST_STAR = 600

/**
 * The wheel of the small sky that puts its sun on the sun of the large sky,
 * at the same size, in a sky box of the large size. The static HTML has the
 * small sky at each width: see `WORDMARK_SIZE`. The glow is about 2% larger.
 *
 * The scaled wheel goes further past the right edge than the large one, but
 * the scroll view of the page clips it.
 */
function smallWheelAsLargeBox(): ViewStyle {
  const { width, height } = wordmarkGeometry('large')
  const small = WHEEL.small
  const large = WHEEL.large
  const scale = large.sun / small.sun
  const half = (small.radius + small.glow) * scale
  const sunY = height - large.lift - large.radius
  const percent = (fraction: number) => `${fraction * 100}%` as const
  return {
    left: percent((large.x - half) / width),
    // The middle of the sun is `glow` below the top of its wheel box.
    top: percent((sunY - small.glow * scale) / height),
    width: percent((half * 2) / width),
  }
}

interface SkyProps {
  size: WordmarkSize
}

/**
 * The sky behind the wordmark: the sun by day, the moon and the stars by
 * night. The two bodies are on one wheel with its middle on or above the
 * ground line. Each change of the theme turns the wheel half a turn, so one
 * body sets behind the ground and the other rises.
 *
 * The parts below the ground line are hidden by the grass and the soil, which
 * come later on the page. Put this before the wordmark, in a box of the same size.
 */
export function Sky({ size }: SkyProps) {
  const ground = useGround()
  const { scheme } = useThemeMode()
  const dark = scheme === 'dark'
  // The wheel always turns the same way, so the count goes up with each
  // change. A turn back would look like a rewind.
  const [sky, setSky] = useState({ scheme, halfTurns: dark ? 1 : 0 })
  if (sky.scheme !== scheme) {
    setSky({ scheme, halfTurns: sky.halfTurns + 1 })
  }

  const { width, height } = wordmarkGeometry(size)
  const { x, lift, radius, sun, glow } = WHEEL[size]
  const half = radius + glow
  const moon = sun * MOON.size

  return (
    <View aria-hidden style={styles.sky}>
      {STARS[size].map((star, index) => (
        <Motion.View
          key={star.x}
          animate={{ opacity: dark ? 1 : 0, scale: dark ? 1 : 0 }}
          transition={dark ? { ...POP, delay: FIRST_STAR + index * STAGGER_INTERVAL } : 'hover'}
          style={[
            styles.star,
            {
              left: `${((star.x - star.r) / width) * 100}%`,
              top: `${((star.y - star.r) / height) * 100}%`,
              width: `${((star.r * 2) / width) * 100}%`,
              backgroundColor: ground.sky.star,
            },
          ]}
        />
      ))}
      <Motion.View
        animate={{ rotate: sky.halfTurns * 180 }}
        transition="orbit"
        style={[
          styles.wheel,
          {
            left: `${((x - half) / width) * 100}%`,
            top: `${((height - lift - half) / height) * 100}%`,
            width: `${((half * 2) / width) * 100}%`,
          },
          size === 'small' && styles.smallAsLarge,
        ]}
      >
        <Svg width="100%" height="100%" viewBox={`${-half} ${-half} ${half * 2} ${half * 2}`}>
          <Circle cx={0} cy={-radius} r={glow} fill={ground.sky.glow} opacity={0.55} />
          <Circle cx={0} cy={-radius} r={sun} fill={ground.sky.sun} />
          {/* The moon is drawn upside down: it is the right way up after a
              half turn. The bite has the colour of the page. */}
          <Circle cx={0} cy={radius} r={moon} fill={ground.sky.moon} />
          <Circle
            cx={-moon * MOON.bite.x}
            cy={radius - moon * MOON.bite.y}
            r={moon * MOON.bite.size}
            fill={ground.page}
          />
        </Svg>
      </Motion.View>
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
    pointerEvents: 'none',
  },
  star: {
    position: 'absolute',
    aspectRatio: 1,
    borderRadius: 999,
  },
  wheel: {
    position: 'absolute',
    aspectRatio: 1,
  },
  smallAsLarge: {
    unstable_minWidth: { [breakpoints.medium]: smallWheelAsLargeBox() },
  },
})
