import { Column, Row, Typography } from '@rootnative/components'
import { useTheme } from '@rootnative/core'
import { Link } from 'expo-router'
import { StyleSheet } from 'react-native'

import { MARK_ORG } from '../lib/brand-marks'
import { LIBRARIES, LINKS } from '../lib/libraries'
import { MAINTAINER } from '../lib/site'
import { BrandMark } from './brand-mark'
import { Reveal } from './reveal'

const NEW_TAB = { target: '_blank', rel: 'noopener' } as const

function ColumnTitle({ children }: { children: string }) {
  const theme = useTheme()

  return (
    <Typography
      variant="labelSmall"
      style={[styles.columnTitle, { color: theme.colors.onSurfaceVariant }]}
    >
      {children.toUpperCase()}
    </Typography>
  )
}

/**
 * A text link of the footer. A text `Button` has a minimum width and centres
 * its label, so a column of short names doesn't line up.
 */
function FooterLink({ href, children }: { href: string; children: string }) {
  const theme = useTheme()
  const external = href.startsWith('http')

  return (
    <Link
      href={href}
      {...(external ? NEW_TAB : undefined)}
      style={[theme.typography.bodyMedium, { color: theme.colors.primary }]}
    >
      {children}
    </Link>
  )
}

/** The end of each page: the name, each project, and the other links. */
export function SiteFooter() {
  const theme = useTheme()

  return (
    <Reveal>
      <Row
        role="contentinfo"
        wrap
        gap="xl"
        justify="space-between"
        style={[styles.footer, { borderTopColor: theme.colors.outlineVariant }]}
      >
        <Column gap="md" style={styles.about}>
          <Row align="center" gap="sm">
            <BrandMark uri={MARK_ORG} size={28} radius={7} label="" />
            <Typography variant="titleMedium" style={styles.name}>
              Root Native
            </Typography>
          </Row>
          <Typography variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
            Built and maintained by{' '}
            <Link href={MAINTAINER.url} {...NEW_TAB} style={{ color: theme.colors.primary }}>
              {MAINTAINER.name}
            </Link>
            . Open source and MIT licensed. The projects are young and they move fast. Open an issue
            or star a repository: that sets what comes next.
          </Typography>
        </Column>

        <Row wrap gap="xl">
          <Column gap="sm">
            <ColumnTitle>Projects</ColumnTitle>
            {LIBRARIES.map(({ name, docsUrl, githubUrl }) => (
              <FooterLink key={name} href={docsUrl ?? githubUrl}>
                {name}
              </FooterLink>
            ))}
          </Column>
          <Column gap="sm">
            <ColumnTitle>More</ColumnTitle>
            <FooterLink href="/showcase">Showcase</FooterLink>
            <FooterLink href={LINKS.examples}>Example app</FooterLink>
            <FooterLink href={LINKS.repositories}>All repositories</FooterLink>
            <FooterLink href={LINKS.org}>GitHub</FooterLink>
          </Column>
        </Row>
      </Row>
    </Reveal>
  )
}

const styles = StyleSheet.create({
  footer: {
    borderTopWidth: 1,
    paddingTop: 32,
  },
  about: {
    flexBasis: 320,
    flexGrow: 1,
    maxWidth: 420,
  },
  name: {
    fontWeight: '800',
  },
  columnTitle: {
    letterSpacing: 2,
    paddingBottom: 4,
  },
})
