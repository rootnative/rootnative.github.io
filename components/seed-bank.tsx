import { Column, Row, Typography } from '@rootnative/components'
import { Link } from 'expo-router'
import { Image, StyleSheet } from 'react-native'

import { useGround } from '../lib/accent'
import { ADD_APP_URL, SHOWCASE_APPS } from '../lib/showcase-apps'

/** The most apps that the home page names. The showcase page has all of them. */
const MAX_APPS = 6

const ICON_SIZE = 56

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
        {SHOWCASE_APPS.slice(0, MAX_APPS).map(({ slug, name, icon }) => (
          <Column key={slug} align="center" gap="xs">
            {/* The name below the icon is the text, so the icon has no label.
                With `lazy`, React adds no preload link for an icon this far
                down the page. */}
            <Image source={{ uri: icon }} loading="lazy" style={styles.icon} />
            <Typography variant="labelLarge" style={{ color: ground.onSoil }}>
              {name}
            </Typography>
          </Column>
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
