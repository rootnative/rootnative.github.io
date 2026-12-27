import { Box, Column, Icon, Row, Typography } from '@rootnative/components'
import { Motion, useGesture, useInterpolatedStyle } from '@rootnative/inertia'
import { Link } from 'expo-router'
import { Fragment } from 'react'
import { StyleSheet, Text } from 'react-native'

import { useGround } from '../lib/accent'
import { statusFromVersion, type Library } from '../lib/libraries'
import { MONO_FONT } from '../lib/typography'
import { useNpmVersion } from '../lib/use-npm-version'
import { BrandMark } from './brand-mark'

const NEW_TAB = { target: '_blank', rel: 'noopener' } as const

const MARK_SIZE = 36

/** How far a card rises under the pointer, in points. */
const CARD_LIFT = 4

/** A text link on the soil. A text `Button` takes the theme colours, which are for the page, not the soil. */
function SoilLink({ href, label, children }: { href: string; label: string; children: string }) {
  const ground = useGround()
  return (
    <Link
      href={href}
      {...NEW_TAB}
      accessibilityLabel={label}
      style={[styles.link, { color: ground.link }]}
    >
      {children}
    </Link>
  )
}

/** A project in a layer of soil: what it is, how to install it, and where to read more. */
export function ProjectCard({
  name,
  icon,
  mark,
  kind,
  description,
  status: fallbackStatus,
  npmPackage,
  install,
  githubUrl,
  docsUrl,
}: Library) {
  const ground = useGround()
  const { version } = useNpmVersion(npmPackage)
  const status = npmPackage ? statusFromVersion(version) : fallbackStatus
  // The card has no action of its own, so it takes the pointer handlers of a
  // plain view: a `Pressable` would add a keyboard stop that goes nowhere.
  const { hovered, pointerHandlers } = useGesture('hover')
  const lift = useInterpolatedStyle(hovered, { translateY: [0, -CARD_LIFT] })
  const fullRule = useInterpolatedStyle(hovered, { scaleX: [0, 1] })

  return (
    <Motion.View {...pointerHandlers} style={[styles.fill, lift]}>
      <Column
        gap="sm"
        p="lg"
        flex={1}
        style={[styles.card, { backgroundColor: ground.card, borderColor: ground.cardLine }]}
      >
        <Box style={[styles.accent, { backgroundColor: ground.ring }]} />
        {/* Under the pointer the short rule grows to the width of the card:
          a second rule over it, which grows from the left edge. */}
        <Motion.View style={[styles.fullRule, { backgroundColor: ground.ring }, fullRule]} />
        {mark ? (
          <BrandMark uri={mark} size={MARK_SIZE} label={`${name} logo`} />
        ) : (
          <Icon source={icon} size={MARK_SIZE} color={ground.onSoil} />
        )}
        <Typography variant="labelSmall" style={[styles.kind, { color: ground.link }]}>
          {kind.toUpperCase()}
        </Typography>
        <Typography level={3} variant="titleLarge" style={[styles.name, { color: ground.onSoil }]}>
          {name}
        </Typography>
        <Typography variant="bodyMedium" style={{ color: ground.onSoil }}>
          {description}
        </Typography>
        {install ? (
          <Typography
            variant="bodySmall"
            style={[
              styles.install,
              { color: ground.onSoil, backgroundColor: ground.code, borderLeftColor: ground.ring },
            ]}
          >
            {/* A line breaks only at a space. The browser can also break after a hyphen,
              and `@rootnative/web-` above `expo` reads as two words. On the web a nested
              `Text` with `numberOfLines={1}` is a span with `white-space: nowrap`. */}
            {install.split(' ').map((word, index) => (
              <Fragment key={index}>
                {index === 0 ? null : ' '}
                <Text numberOfLines={1}>{word}</Text>
              </Fragment>
            ))}
          </Typography>
        ) : null}
        <Row align="center" justify="space-between" wrap gap="sm" style={styles.footer}>
          <Typography variant="labelSmall" style={[styles.meta, { color: ground.onSoilMuted }]}>
            {version ? `${status} · ${version}` : status}
          </Typography>
          <Row gap="md">
            {docsUrl ? (
              <SoilLink href={docsUrl} label={`Docs for ${name}`}>
                Docs ↗
              </SoilLink>
            ) : null}
            <SoilLink href={githubUrl} label={`GitHub repository for ${name}`}>
              GitHub ↗
            </SoilLink>
          </Row>
        </Row>
      </Column>
    </Motion.View>
  )
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  card: {
    borderWidth: 1,
  },
  fullRule: {
    position: 'absolute',
    top: -1,
    left: -1,
    right: -1,
    height: 3,
    transformOrigin: 'left',
  },
  accent: {
    position: 'absolute',
    top: -1,
    left: 24,
    width: 52,
    height: 3,
  },
  kind: {
    fontFamily: MONO_FONT,
    letterSpacing: 2,
    fontWeight: '700',
    marginTop: 6,
  },
  name: {
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  install: {
    fontFamily: MONO_FONT,
    borderLeftWidth: 3,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginTop: 6,
  },
  footer: {
    marginTop: 'auto',
    paddingTop: 8,
  },
  meta: {
    fontFamily: MONO_FONT,
    letterSpacing: 1,
  },
  link: {
    fontSize: 14,
    fontWeight: '600',
  },
})
