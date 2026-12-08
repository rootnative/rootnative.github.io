import { Box, Column, Icon, Row, Typography } from '@rootnative/components'
import { Link } from 'expo-router'
import { StyleSheet } from 'react-native'

import { useGround } from '../lib/accent'
import { statusFromVersion, type Library } from '../lib/libraries'
import { MONO_FONT } from '../lib/typography'
import { useNpmVersion } from '../lib/use-npm-version'
import { BrandMark } from './brand-mark'

const NEW_TAB = { target: '_blank', rel: 'noopener' } as const

const MARK_SIZE = 36

/** A text link on the soil. A text `Button` takes the theme colours, which are for the page, not the soil. */
function SoilLink({ href, children }: { href: string; children: string }) {
  const ground = useGround()
  return (
    <Link href={href} {...NEW_TAB} style={[styles.link, { color: ground.link }]}>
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

  return (
    <Column
      gap="sm"
      p="lg"
      flex={1}
      style={[styles.card, { backgroundColor: ground.card, borderColor: ground.cardLine }]}
    >
      <Box style={[styles.accent, { backgroundColor: ground.ring }]} />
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
          {install}
        </Typography>
      ) : null}
      <Row align="center" justify="space-between" wrap gap="sm" style={styles.footer}>
        <Typography variant="labelSmall" style={[styles.meta, { color: ground.onSoilMuted }]}>
          {version ? `${status} · ${version}` : status}
        </Typography>
        <Row gap="md">
          {docsUrl ? <SoilLink href={docsUrl}>Docs ↗</SoilLink> : null}
          <SoilLink href={githubUrl}>GitHub ↗</SoilLink>
        </Row>
      </Row>
    </Column>
  )
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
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
