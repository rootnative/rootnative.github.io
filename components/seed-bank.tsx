import { Column, Row, Typography } from '@rootnative/components'
import { Motion, useInterpolatedStyle, useInView } from '@rootnative/inertia'
import { Link } from 'expo-router'
import { useRef } from 'react'
import { Image, StyleSheet, type ViewInstance } from 'react-native'

import { useGround } from '../lib/accent'
import { ENTRANCE_MARKER, POP } from '../lib/motion'
import { ADD_APP_URL, SHOWCASE_APPS } from '../lib/showcase-apps'

/** The most apps that the home page names. The showcase page has all of them. */
const MAX_APPS = 6

const ICON_SIZE = 56

/**
 * The first icon waits for the box around it, which rises in when it comes
 * into view. Each icon after it waits this much longer, so they pop one by one.
 */
const FIRST_POP = 260
const POP_INTERVAL = 110

interface SeedProps {
  name: string
  icon: string
  /** The place of the app in the row: it sets the wait. */
  index: number
}

/**
 * One app: its icon pops and its name fades in when the visitor scrolls to
 * it. Each starts hidden by an animated style, so each has the entrance
 * marker by hand: rule 4 of the static export.
 */
function Seed({ name, icon, index }: SeedProps) {
  const ground = useGround()
  const ref = useRef<ViewInstance>(null)
  const seen = useInView(ref, {
    amount: 0.6,
    transition: { ...POP, delay: FIRST_POP + index * POP_INTERVAL },
  })
  // `pop` goes past 1, and the scale goes with it.
  const iconSeen = useInterpolatedStyle(
    seen,
    { opacity: [0, 1], scale: [0.4, 1] },
    { extrapolate: 'extend' },
  )
  const nameSeen = useInterpolatedStyle(seen, { opacity: [0, 1] })

  return (
    <Column align="center" gap="xs">
      {/* The name below the icon is the text, so the icon has no label.
          With `lazy`, React adds no preload link for an icon this far
          down the page. */}
      <Motion.View ref={ref} dataSet={ENTRANCE_MARKER} style={iconSeen}>
        <Image source={{ uri: icon }} loading="lazy" style={styles.icon} />
      </Motion.View>
      <Motion.View dataSet={ENTRANCE_MARKER} style={nameSeen}>
        <Typography variant="labelLarge" style={{ color: ground.onSoil }}>
          {name}
        </Typography>
      </Motion.View>
    </Column>
  )
}

/** The apps that grew from the projects, in the deepest layer: the newest ones, and the way to all of them. */
export function SeedBank() {
  const ground = useGround()
  const link = [styles.link, { color: ground.link }]

  return (
    <Column
      gap="lg"
      p="lg"
      style={[styles.box, { backgroundColor: ground.card, borderColor: ground.cardLine }]}
    >
      <Row gap="lg" wrap>
        {SHOWCASE_APPS.slice(0, MAX_APPS).map(({ slug, name, icon }, index) => (
          <Seed key={slug} name={name} icon={icon} index={index} />
        ))}
      </Row>
      <Row gap="lg" wrap>
        <Link href="/showcase" style={link}>
          See the showcase →
        </Link>
        <Link href={ADD_APP_URL} target="_blank" rel="noopener" style={link}>
          Add your app ↗
        </Link>
      </Row>
    </Column>
  )
}

const styles = StyleSheet.create({
  box: {
    borderWidth: 1,
  },
  icon: {
    width: ICON_SIZE,
    height: ICON_SIZE,
    borderRadius: 14,
  },
  link: {
    fontSize: 15,
    fontWeight: '700',
  },
})
