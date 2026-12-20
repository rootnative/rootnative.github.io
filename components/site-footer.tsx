import { Column, Row, Typography } from '@rootnative/components'
import { Link } from 'expo-router'
import { StyleSheet, View } from 'react-native'
import Svg, { Defs, Path, Pattern, Rect } from 'react-native-svg'

import { useGround } from '../lib/accent'
import { MARK_ORG } from '../lib/brand-marks'
import { LIBRARIES, LINKS, SOCIAL } from '../lib/libraries'
import { MAINTAINER } from '../lib/site'
import { MONO_FONT } from '../lib/typography'
import { BuiltWith } from './built-with'
import { BrandMark } from './brand-mark'
import { Reveal } from './reveal'
import { PageWidth, WaveEdge } from './soil'

const NEW_TAB = { target: '_blank', rel: 'noopener' } as const

function ColumnTitle({ children }: { children: string }) {
  const ground = useGround()
  return (
    <Typography variant="labelSmall" style={[styles.columnTitle, { color: ground.onSoilMuted }]}>
      {children.toUpperCase()}
    </Typography>
  )
}

/**
 * A text link of the footer. A text `Button` has a minimum width and centres
 * its label, so a column of short names doesn't line up.
 */
function FooterLink({ href, children }: { href: string; children: string }) {
  const ground = useGround()
  const external = href.startsWith('http')
  return (
    <Link
      href={href}
      {...(external ? NEW_TAB : undefined)}
      style={[styles.link, { color: ground.onSoil }]}
    >
      {children}
    </Link>
  )
}

/** Faint layers of rock, so the bedrock reads as stone and not as a flat band. */
function Strata() {
  const ground = useGround()
  return (
    <View aria-hidden style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern id="strata" width={240} height={36} patternUnits="userSpaceOnUse">
            <Path
              d="M0 18 C40 14 80 22 120 18 C160 14 200 22 240 18"
              stroke={ground.onBedrock}
              strokeWidth={1}
              fill="none"
              opacity={0.07}
            />
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#strata)" />
      </Svg>
    </View>
  )
}

interface SiteFooterProps {
  /** Room on the right for the depth gauge of the home page, in points. */
  gaugeRoom?: number
}

/**
 * The end of each page: the bedrock under the soil, with the name, each
 * project, and the other links.
 */
export function SiteFooter({ gaugeRoom = 0 }: SiteFooterProps) {
  const ground = useGround()
  const muted = { color: ground.onSoilMuted }

  return (
    <View role="contentinfo" style={{ backgroundColor: ground.bedrock }}>
      <WaveEdge color={ground.bedrock} seed={9} />
      <Strata />
      <PageWidth style={styles.inner}>
        <Reveal>
          <Column gap="xl" style={{ paddingRight: gaugeRoom }}>
            <Row
              justify="space-between"
              wrap
              gap="sm"
              style={[styles.strip, { borderBottomColor: ground.cardLine }]}
            >
              <Typography variant="labelMedium" style={[styles.mono, muted]}>
                BEDROCK · NATIVE LAYER
              </Typography>
              <Typography variant="labelMedium" style={[styles.mono, muted]}>
                iOS · ANDROID · WEB
              </Typography>
            </Row>

            <Row wrap gap="xl" justify="space-between">
              <Column gap="md" style={styles.about}>
                <Row align="center" gap="sm">
                  <BrandMark uri={MARK_ORG} size={36} radius={9} label="" />
                  <Typography variant="titleLarge" style={[styles.name, { color: ground.onSoil }]}>
                    Root Native
                  </Typography>
                </Row>
                <Typography variant="bodyLarge" style={{ color: ground.onSoil }}>
                  Open-source packages for React Native and Expo, from the root.
                </Typography>
                <Typography variant="bodyMedium" style={muted}>
                  Built and maintained by{' '}
                  <Link href={MAINTAINER.url} {...NEW_TAB} style={{ color: ground.link }}>
                    {MAINTAINER.name}
                  </Link>
                  . The projects are young and they move fast. Open an issue or star a repository:
                  that sets what comes next.
                </Typography>
              </Column>

              <Row role="navigation" aria-label="Footer" wrap gap="xl" style={styles.columns}>
                <Column gap="sm">
                  <ColumnTitle>Projects</ColumnTitle>
                  {LIBRARIES.map(({ name, kind, docsUrl, githubUrl }) => (
                    <Row key={name} align="baseline" gap="sm">
                      <FooterLink href={docsUrl ?? githubUrl}>{name}</FooterLink>
                      <Typography variant="labelSmall" style={[styles.kind, muted]}>
                        {kind.toLowerCase()}
                      </Typography>
                    </Row>
                  ))}
                </Column>
                <Column gap="sm">
                  <ColumnTitle>More</ColumnTitle>
                  <FooterLink href="/showcase">Showcase</FooterLink>
                  <FooterLink href={LINKS.examples}>Example app</FooterLink>
                  <FooterLink href={LINKS.repositories}>All repositories</FooterLink>
                  <FooterLink href={LINKS.org}>GitHub</FooterLink>
                </Column>
                <Column gap="sm">
                  <ColumnTitle>Community</ColumnTitle>
                  {SOCIAL.map(({ name, url }) => (
                    <FooterLink key={name} href={url}>
                      {name}
                    </FooterLink>
                  ))}
                </Column>
              </Row>
            </Row>

            <Row
              justify="space-between"
              wrap
              gap="sm"
              style={[styles.bottom, { borderTopColor: ground.cardLine }]}
            >
              <Typography variant="bodySmall" style={muted}>
                Open source, MIT licensed.
              </Typography>
              <Row align="center" gap="sm" wrap style={styles.builtWith}>
                <Typography variant="bodySmall" style={muted}>
                  This site is built with our own packages.
                </Typography>
                <BuiltWith variant="link" />
              </Row>
            </Row>
          </Column>
        </Reveal>
      </PageWidth>
    </View>
  )
}

const styles = StyleSheet.create({
  inner: {
    paddingTop: 40,
    paddingBottom: 48,
    zIndex: 2,
  },
  strip: {
    borderBottomWidth: 1,
    borderStyle: 'dashed',
    paddingBottom: 16,
  },
  mono: {
    fontFamily: MONO_FONT,
    letterSpacing: 3,
    fontWeight: '700',
  },
  // Both blocks shrink to the width of a small phone. Without it the text and
  // the columns of links went past the edge of the screen at 320 wide.
  about: {
    flexBasis: 320,
    flexGrow: 1,
    flexShrink: 1,
    maxWidth: 440,
  },
  name: {
    fontWeight: '800',
  },
  columns: {
    columnGap: 64,
    flexShrink: 1,
  },
  columnTitle: {
    fontFamily: MONO_FONT,
    letterSpacing: 2,
    paddingBottom: 4,
  },
  link: {
    fontSize: 15,
    fontWeight: '600',
  },
  kind: {
    fontFamily: MONO_FONT,
  },
  bottom: {
    borderTopWidth: 1,
    paddingTop: 20,
  },
  // A row is as wide as its content and doesn't shrink, so on a phone the link went past the
  // edge of the screen and never wrapped.
  builtWith: {
    flexShrink: 1,
  },
})
