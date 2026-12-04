import { Column, Row, Typography } from '@rootnative/components'
import { Link } from 'expo-router'
import { Image, StyleSheet } from 'react-native'

import { SHOWCASE_APPS } from '../lib/showcase-apps'
import { Button } from './button'
import { ChiselCard } from './chisel-card'
import { Reveal } from './reveal'

/** The most apps that the home page names. The showcase page has all of them. */
const MAX_APPS = 6

const ICON_SIZE = 56

/** The way from the home page to the showcase: the newest apps, and a link to all of them. */
export function ShowcaseSection() {
  return (
    <Reveal>
      <ChiselCard>
        <Row align="center" justify="space-between" gap="lg" wrap p="xl">
          <Row gap="lg" wrap>
            {SHOWCASE_APPS.slice(0, MAX_APPS).map(({ slug, name, icon }) => (
              <Column key={slug} align="center" gap="xs">
                {/* The name below the icon is the text, so the icon has no label.
                    The section is far below the first screen. With `lazy`, React
                    adds no preload link for the icons, so they compete less with
                    the JS on a slow network. */}
                <Image source={{ uri: icon }} loading="lazy" style={styles.icon} />
                <Typography variant="labelLarge">{name}</Typography>
              </Column>
            ))}
          </Row>
          <Link href="/showcase" asChild>
            <Button variant="filled" size="medium" trailingIcon="arrow-right">
              See the showcase
            </Button>
          </Link>
        </Row>
      </ChiselCard>
    </Reveal>
  )
}

const styles = StyleSheet.create({
  icon: {
    width: ICON_SIZE,
    height: ICON_SIZE,
    borderRadius: 14,
  },
})
