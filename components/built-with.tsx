import { Column, Dialog, IconButton, Row, Typography } from '@rootnative/components'
import { useTheme } from '@rootnative/core'
import { Motion } from '@rootnative/inertia'
import { useState } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'

import packageJson from '../package.json'
import { useAccent, useGround } from '../lib/accent'
import { ENTRANCE, STAGGER_INTERVAL } from '../lib/motion'
import { MONO_FONT } from '../lib/typography'
import { Button } from './button'
import { LinkButton } from './link-button'

/** Where the source of this site is. */
const SOURCE_URL = 'https://github.com/rootnative/rootnative.github.io'

/**
 * What this site is made of, as the layers of a core sample: the part that a
 * visitor sees is at the top, and what it stands on is at the bottom. `dep` is
 * the package in `package.json` that gives the layer its version, so the
 * number is always the one that the site was built with. `own` is a package
 * of Root Native: the popup marks those, because the point of it is that the
 * site is built with the packages it presents.
 */
const LAYERS = [
  {
    name: 'ui',
    own: true,
    dep: '@rootnative/components',
    role: 'The buttons, the cards, the text and the theme. This popup too.',
  },
  {
    name: 'inertia',
    own: true,
    dep: '@rootnative/inertia',
    role: 'Each motion: the log drop, the roots, the seasons and the animals in the soil.',
  },
  {
    name: 'web',
    own: true,
    dep: '@rootnative/web-expo',
    role: 'The web runtime. It turns the React Native code of this page into HTML, with no react-native-web.',
  },
  {
    name: 'seo',
    own: true,
    dep: '@rootnative/seo',
    role: 'The head tags, the sitemap and the data that a search engine reads.',
  },
  {
    name: 'Expo and React Native',
    own: false,
    dep: 'expo',
    role: 'The bedrock. Expo Router writes each page as a static file.',
  },
] as const

const DEPENDENCIES: Record<string, string | undefined> = packageJson.dependencies

/** The version of a package, with no range mark: `~58.0.23` is `58.0.23`. */
function versionOf(dep: string) {
  return (DEPENDENCIES[dep] ?? '').replace(/^[~^]/, '')
}

/** The label of the icon button and the title of the popup. */
const TITLE = 'Built with our own packages'

/** The text of the hero button: a question, so a visitor knows that a press gives the answer. */
const QUESTION = 'Want to know the stack?'

/** Each layer comes in after the one above it, as a drill goes down. The first one waits for the popup. */
const FIRST_LAYER = 180
const LAYER_INTERVAL = STAGGER_INTERVAL + 30

interface SampleProps {
  visible: boolean
  onDismiss: () => void
}

/** The popup: a `Dialog` of `@rootnative/components`, so the popup is a sample of the library too. */
function Sample({ visible, onDismiss }: SampleProps) {
  const theme = useTheme()
  const accent = useAccent()
  const ground = useGround()
  const ownCount = LAYERS.filter(({ own }) => own).length
  // The core has the colours of the page: the three layers, the deep soil, the bedrock.
  const tones = [...ground.layers.map(({ color }) => color), ground.soilDeep, ground.bedrock]

  return (
    <Dialog visible={visible} onDismiss={onDismiss}>
      <Dialog.Icon icon="layers-triple-outline" />
      <Dialog.Title>{TITLE}</Dialog.Title>
      <Dialog.Content style={styles.content}>
        {/* On a phone the popup is as high as the screen, and the list is
            longer: it scrolls, and the title and the buttons stay. */}
        <ScrollView style={styles.content} contentContainerStyle={styles.sample}>
          <Typography variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
            This site runs on the packages that it presents. A core sample shows it: {ownCount} of
            its {LAYERS.length} layers are Root Native packages.
          </Typography>
          <View>
            {LAYERS.map(({ name, own, dep, role }, index) => (
              <Motion.View
                key={name}
                initial={{ opacity: 0, translateY: -12 }}
                animate={{ opacity: 1, translateY: 0 }}
                transition={{ ...ENTRANCE, delay: FIRST_LAYER + index * LAYER_INTERVAL }}
                style={styles.layer}
              >
                <View style={[styles.core, { backgroundColor: tones[index % tones.length] }]}>
                  <Typography variant="labelSmall" style={[styles.mono, { color: ground.onSoil }]}>
                    {String(index + 1).padStart(2, '0')}
                  </Typography>
                </View>
                <Column gap="xs" style={styles.text}>
                  <Row align="center" gap="sm" wrap>
                    <Typography
                      variant="titleMedium"
                      style={[styles.name, own ? { color: accent.text } : undefined]}
                    >
                      {name}
                    </Typography>
                    <Typography
                      variant="labelSmall"
                      style={[
                        styles.tag,
                        own
                          ? { color: accent.text, borderColor: accent.text }
                          : {
                              color: theme.colors.onSurfaceVariant,
                              borderColor: theme.colors.outlineVariant,
                            },
                      ]}
                    >
                      {own ? 'ROOT NATIVE' : 'THE BASE'}
                    </Typography>
                  </Row>
                  <Row>
                    <Typography
                      variant="labelSmall"
                      style={[styles.mono, { color: theme.colors.onSurfaceVariant }]}
                    >
                      {dep} · {versionOf(dep)}
                    </Typography>
                  </Row>
                  <Typography variant="bodyMedium" style={{ color: theme.colors.onSurface }}>
                    {role}
                  </Typography>
                </Column>
              </Motion.View>
            ))}
          </View>
        </ScrollView>
      </Dialog.Content>
      <Dialog.Actions>
        <LinkButton href={SOURCE_URL} variant="text">
          Source of this site ↗
        </LinkButton>
        <Button variant="text" onPress={onDismiss}>
          Close
        </Button>
      </Dialog.Actions>
    </Dialog>
  )
}

interface BuiltWithProps {
  /** A button with a question for the hero, an icon button for the top bar, or a line of text for the footer. */
  variant: 'button' | 'icon' | 'link'
  /** The size of the button variant. The hero takes a smaller one on a phone. */
  size?: 'small' | 'medium'
}

/**
 * Opens the popup that shows what this site is built with. Each one has a
 * popup of its own, so a page can have one in the top bar and one in the
 * footer. It needs a `PortalHost` above it, which `app/_layout.tsx` has.
 */
export function BuiltWith({ variant, size = 'medium' }: BuiltWithProps) {
  const { soft, onSoft } = useAccent()
  const ground = useGround()
  const [open, setOpen] = useState(false)

  return (
    <>
      {variant === 'button' ? (
        <Button
          variant="tonal"
          size={size}
          leadingIcon="layers-triple-outline"
          trailingIcon="arrow-right"
          onPress={() => setOpen(true)}
        >
          {QUESTION}
        </Button>
      ) : variant === 'icon' ? (
        <IconButton
          variant="outlined"
          shape="square"
          containerColor={soft}
          contentColor={onSoft}
          icon="layers-triple-outline"
          accessibilityLabel={TITLE}
          onPress={() => setOpen(true)}
          style={[styles.border, { borderColor: soft }]}
        />
      ) : (
        <Pressable role="button" onPress={() => setOpen(true)}>
          <Typography variant="bodySmall" style={[styles.link, { color: ground.link }]}>
            See the packages →
          </Typography>
        </Pressable>
      )}
      <Sample visible={open} onDismiss={() => setOpen(false)} />
    </>
  )
}

const styles = StyleSheet.create({
  border: {
    borderWidth: 2,
  },
  link: {
    fontWeight: '700',
  },
  content: {
    flexShrink: 1,
  },
  sample: {
    gap: 16,
  },
  layer: {
    flexDirection: 'row',
  },
  // The layers touch, so their left ends make one core.
  core: {
    width: 44,
    alignItems: 'center',
    paddingTop: 14,
  },
  text: {
    flex: 1,
    paddingVertical: 10,
    paddingLeft: 14,
  },
  name: {
    fontWeight: '800',
  },
  tag: {
    fontFamily: MONO_FONT,
    letterSpacing: 1,
    fontWeight: '700',
    borderWidth: 1,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  mono: {
    fontFamily: MONO_FONT,
    letterSpacing: 0.5,
  },
})
