import { Box, Card, Column, Icon, Row, Typography } from '@rootnative/components'
import { useTheme } from '@rootnative/core'
import {
  Motion,
  Presence,
  useColorTransition,
  useGesture,
  useInterpolatedStyle,
  useInView,
  useTransform,
} from '@rootnative/inertia'
import { useRef, useState } from 'react'
import { StyleSheet, type ViewInstance } from 'react-native'

import { statusFromVersion, type Library } from '../lib/libraries'
import { ENTRANCE_MARKER, IN_VIEW } from '../lib/motion'
import { MONO_FONT } from '../lib/typography'
import { useNpmVersion } from '../lib/use-npm-version'
import { BrandMark } from './brand-mark'
import { CardPreview } from './card-preview'
import { ChiselCard } from './chisel-card'
import { LinkButton } from './link-button'

/** How far a card travels on its way in, in points. */
const REVEAL_TRAVEL = 28

const MARK_SIZE = 44

/** Height of a card's live preview region, in points. */
const PREVIEW_HEIGHT = 128

const PILL_HIDDEN = { opacity: 0, scale: 0.8 }

type LibraryCardProps = Library

export function LibraryCard({
  name,
  icon,
  mark,
  description,
  status: fallbackStatus,
  npmPackage,
  install,
  meta,
  githubUrl,
  docsUrl,
  featured,
  preview,
}: LibraryCardProps) {
  const theme = useTheme()
  const { version, ready } = useNpmVersion(npmPackage)
  // A pill that the export snapshot knows is in the first paint, and the card's
  // own reveal is its entrance. Only a pill that arrives later animates in.
  const [readyAtMount] = useState(ready)
  const pillInitial = readyAtMount ? false : PILL_HIDDEN
  // Derive status from the published version, falling back to the static one.
  const status = npmPackage ? statusFromVersion(version) : fallbackStatus

  // The entrance. It starts when the card arrives on screen, not on a delay
  // counted from page load, so a card below the fold still enters where the
  // visitor sees it. The card holds its own ref and answers for itself —
  // `useInView` needs nothing from the page.
  const cardRef = useRef<ViewInstance>(null)
  const inView = useInView(cardRef, IN_VIEW)
  const revealStyle = useInterpolatedStyle(inView, {
    opacity: [0, 1],
    translateY: [REVEAL_TRAVEL, 0],
  })

  // One gesture, four animated targets. `useGesture` exists for exactly this:
  // the `gesture` prop animates only the element that carries it, and the
  // lift, the side faces, the frame, and the mark are four different elements.
  //
  // `pointerHandlers` is the bag keyed for a plain `View`
  // (`onPointerEnter` / `onPointerLeave` / `onFocus` / `onBlur`), which is what
  // this surface is: a card with no action of its own. The `Pressable` bag
  // would cost five dead keyboard stops, because a `Pressable` is a focusable
  // element by default. Both bags hold the same callbacks by reference, so
  // they cannot drift apart. New in inertia 0.0.12; this was four hand-mapped
  // props before.
  const { hovered, focused, pointerHandlers } = useGesture('hover')
  // Focus counts as well as hover, so a visitor who tabs to a button inside
  // the card gets the same highlight a pointer gets. DOM focus bubbles, so
  // the wrapper sees a child's focus without being focusable itself.
  const active = useTransform(() => {
    'worklet'
    return Math.max(hovered.value, focused.value)
  })
  const liftStyle = useInterpolatedStyle(active, { translateX: [0, -4], translateY: [0, -4] })
  const borderStyle = useColorTransition(active, [
    theme.colors.outlineVariant,
    theme.colors.primary,
  ])
  const markStyle = useInterpolatedStyle(active, { scale: [1, 1.08] })

  // One container role per status, most-released first.
  const statusColors = {
    stable: { bg: theme.colors.primaryContainer, fg: theme.colors.onPrimaryContainer },
    experimental: { bg: theme.colors.surfaceVariant, fg: theme.colors.onSurfaceVariant },
    'in the lab': { bg: theme.colors.surfaceVariant, fg: theme.colors.onSurfaceVariant },
  }[status]

  return (
    // The entrance is the outer layer and the hover is the inner one, so a
    // pointer that arrives mid-entrance does not fight it for `translateY`.
    //
    // No `initial` on the outer view — the card starts hidden because its
    // in-view value starts at 0, which the library cannot see. It carries the
    // marker by hand. See `ENTRANCE_MARKER`.
    <Motion.View ref={cardRef} dataSet={ENTRANCE_MARKER} style={[styles.fill, revealStyle]}>
      <Motion.View {...pointerHandlers} style={[styles.fill, liftStyle]}>
        <ChiselCard style={styles.fill} frameStyle={borderStyle}>
          {preview ? (
            <Card.Media height={PREVIEW_HEIGHT}>
              <CardPreview kind={preview} />
            </Card.Media>
          ) : null}
          <Column p="lg" gap="md" flex={1}>
            {/* `wrap` because a narrow card has to fit a long name beside two
                pills. Without it the card clips the version pill at its edge. */}
            <Row align="center" gap="md" wrap>
              {mark ? (
                // A brand mark carries its own colours, so it gets no themed
                // container behind it — a tint would fight the mark's palette.
                <Motion.View style={markStyle}>
                  <BrandMark uri={mark} size={MARK_SIZE} label={`${name} logo`} />
                </Motion.View>
              ) : (
                <Box
                  align="center"
                  justify="center"
                  style={[styles.iconBadge, { backgroundColor: theme.colors.primaryContainer }]}
                >
                  <Icon source={icon} size={24} color={theme.colors.onPrimaryContainer} />
                </Box>
              )}
              <Column>
                <Typography
                  level={3}
                  variant={featured ? 'headlineSmall' : 'titleLarge'}
                  style={styles.name}
                >
                  {name}
                </Typography>
                {npmPackage ? (
                  <Typography
                    variant="labelMedium"
                    style={[styles.mono, { color: theme.colors.onSurfaceVariant }]}
                  >
                    {npmPackage}
                  </Typography>
                ) : null}
              </Column>
              {/* A pill with no snapshot version waits for the npm registry.
                  `Presence` gives it an entrance instead of letting it appear
                  in one frame. */}
              <Row align="center" gap="sm" style={styles.tags}>
                <Presence>
                  {ready ? (
                    <Motion.View
                      key="status"
                      initial={pillInitial}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={PILL_HIDDEN}
                      transition="pill"
                    >
                      <Box px="sm" py="xs" style={{ backgroundColor: statusColors.bg }}>
                        <Typography variant="labelSmall" style={{ color: statusColors.fg }}>
                          {status}
                        </Typography>
                      </Box>
                    </Motion.View>
                  ) : null}
                  {ready && version ? (
                    <Motion.View
                      key="version"
                      initial={pillInitial}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={PILL_HIDDEN}
                      transition="pill"
                    >
                      <Box
                        px="sm"
                        py="xs"
                        style={[
                          styles.versionPill,
                          {
                            borderColor: theme.colors.outlineVariant,
                            backgroundColor: theme.colors.surfaceContainerLow,
                          },
                        ]}
                      >
                        <Typography
                          variant="labelSmall"
                          style={{ color: theme.colors.onSurfaceVariant }}
                        >
                          {version}
                        </Typography>
                      </Box>
                    </Motion.View>
                  ) : null}
                </Presence>
              </Row>
            </Row>

            <Typography
              variant={featured ? 'bodyLarge' : 'bodyMedium'}
              style={[styles.description, { color: theme.colors.onSurfaceVariant }]}
            >
              {description}
            </Typography>

            {meta ? (
              <Typography variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant }}>
                {meta}
              </Typography>
            ) : null}

            {install ? (
              <Typography
                variant="labelMedium"
                selectable
                style={[styles.mono, { color: theme.colors.onSurface }]}
              >
                {install}
              </Typography>
            ) : null}

            <Row align="center" gap="md" wrap style={styles.footer}>
              {docsUrl ? (
                <LinkButton href={docsUrl} variant="tonal" trailingIcon="arrow-top-right">
                  Docs
                </LinkButton>
              ) : null}
              <LinkButton href={githubUrl} variant="outlined" leadingIcon="github">
                GitHub
              </LinkButton>
            </Row>
          </Column>
        </ChiselCard>
      </Motion.View>
    </Motion.View>
  )
}

const styles = StyleSheet.create({
  // The reveal and hover wrappers sit between the grid cell and the card, so
  // both have to pass the cell height through for cards of equal height.
  fill: {
    flex: 1,
  },
  iconBadge: {
    width: MARK_SIZE,
    height: MARK_SIZE,
  },
  name: {
    fontWeight: '700',
  },
  mono: {
    fontFamily: MONO_FONT,
  },
  tags: {
    marginLeft: 'auto',
  },
  versionPill: {
    borderWidth: 1,
  },
  description: {
    flexGrow: 1,
  },
  footer: {
    marginTop: 'auto',
  },
})
