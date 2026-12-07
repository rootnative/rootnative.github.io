import { Column, Icon, Row, Typography } from '@rootnative/components'
import { useTheme } from '@rootnative/core'
import {
  Motion,
  Presence,
  Stagger,
  useInView,
  useShouldReduceMotion,
  useValueChange,
} from '@rootnative/inertia'
import { useEffect, useRef, useState } from 'react'
import { Pressable, StyleSheet, useWindowDimensions, View, type ViewInstance } from 'react-native'

import { useAccent } from '../lib/accent'
import { chisel, CUT } from '../lib/chisel'
import { DEPTH } from '../lib/depth'
import { LIBRARIES, type Library } from '../lib/libraries'
import { SLIDE_DURATION, STAGGER_INTERVAL } from '../lib/motion'
import { MONO_FONT } from '../lib/typography'
import { useNpmVersion } from '../lib/use-npm-version'
import { BrandMark } from './brand-mark'
import { DepthLayer } from './depth-layer'
import { LinkButton } from './link-button'
import { Rise } from './rise'

const PANEL_SHAPE = chisel(CUT.card)
const SLAB_CUT = 20
const SLAB_SHAPE = chisel(SLAB_CUT)
const TAB_SHAPE = chisel(CUT.button)

/** How far each slab behind the front one shows above it, in points. */
const STACK_STEP = 10
/**
 * The height of the stage at the default font size. It is fixed, so a slide with a
 * longer sentence doesn't move the page. It grows with the user's font size, as the
 * text does. The padding doesn't grow, so the larger height leaves some room to spare.
 */
const STAGE_HEIGHT = 292

const MARK_SIZE = 56
const TAB_SIZE = 40
const TAB_MARK_SIZE = 22

function twoDigits(value: number) {
  return String(value).padStart(2, '0')
}

function Mark({ mark, icon, size }: Pick<Library, 'mark' | 'icon'> & { size: number }) {
  const theme = useTheme()

  return mark ? (
    <BrandMark uri={mark} size={size} label="" />
  ) : (
    <Icon source={icon} size={size} color={theme.colors.primary} />
  )
}

function Slide({ name, kind, tagline, mark, icon, npmPackage, docsUrl, githubUrl }: Library) {
  const theme = useTheme()
  const { version } = useNpmVersion(npmPackage)
  const muted = { color: theme.colors.onSurfaceVariant }

  return (
    <Column gap="md" p="lg" flex={1} justify="space-between">
      {/* The lines of a slide arrive one after the other, behind the slab. */}
      <Stagger interval={STAGGER_INTERVAL}>
        <Rise>
          <Row align="center" gap="md">
            <Mark mark={mark} icon={icon} size={MARK_SIZE} />
            <Column flex={1}>
              <Typography
                variant="labelSmall"
                style={[styles.kind, { color: theme.colors.primary }]}
              >
                {kind.toUpperCase()}
              </Typography>
              {/* No `level`: the card of the project below has the heading. */}
              <Typography variant="headlineMedium" style={styles.name}>
                {name}
              </Typography>
              <Typography variant="labelMedium" style={[styles.mono, muted]}>
                {npmPackage}
              </Typography>
            </Column>
          </Row>
        </Rise>
        <Rise>
          <Typography variant="bodyLarge" style={muted}>
            {tagline}
          </Typography>
        </Rise>
        <Rise>
          {/* A short row: it must fit beside the button on a phone. */}
          <Row align="center" justify="space-between" gap="sm">
            {docsUrl ? (
              <LinkButton href={docsUrl} variant="tonal" trailingIcon="arrow-top-right">
                Docs
              </LinkButton>
            ) : (
              <LinkButton href={githubUrl} variant="outlined" leadingIcon="github">
                GitHub
              </LinkButton>
            )}
            {version ? (
              <Typography variant="labelMedium" style={[styles.mono, muted]}>
                v{version}
              </Typography>
            ) : null}
          </Row>
        </Rise>
      </Stagger>
    </Column>
  )
}

/**
 * The picture of the hero: one project at a time, as the front slab of a
 * stack. The front slab leaves upward and the next one rises to its place.
 *
 * The slides repeat what the cards below say, so they add no heading and no
 * hidden text: only the slide at the front is in the page, and the static
 * export has the first one. The tabs are the way to each slide for a keyboard
 * and for a visitor who asks for less motion, who gets no timer.
 */
export function HeroSlider() {
  const theme = useTheme()
  const { panel, onPanel, panelShade, accentSide } = useAccent()
  const reduceMotion = useShouldReduceMotion()
  // 1 on the server and during hydration, so the first render matches the static HTML.
  const { fontScale } = useWindowDimensions()

  const [index, setIndex] = useState(0)
  const [held, setHeld] = useState(false)
  // The first slide is in the static HTML. It must not start hidden.
  const [moved, setMoved] = useState(false)

  const panelRef = useRef<ViewInstance>(null)
  const inView = useInView(panelRef, { once: false })
  const [visible, setVisible] = useState(true)
  useValueChange(inView, (current) => setVisible(current > 0.5))

  const running = !held && !reduceMotion && visible

  useEffect(() => {
    if (!running) {
      return
    }
    const timer = setTimeout(() => {
      setMoved(true)
      setIndex((current) => (current + 1) % LIBRARIES.length)
    }, SLIDE_DURATION)
    return () => clearTimeout(timer)
  }, [running, index])

  const library = LIBRARIES[index]
  const hold = () => setHeld(true)
  const release = () => setHeld(false)

  return (
    <View
      ref={panelRef}
      role="group"
      aria-label="The Root Native projects"
      onPointerEnter={hold}
      onPointerLeave={release}
      onFocus={hold}
      onBlur={release}
    >
      <DepthLayer cut={CUT.card} depth={DEPTH.panel} color={accentSide} />
      <View style={[styles.panel, PANEL_SHAPE, { backgroundColor: panel }]}>
        <Row align="center" justify="space-between">
          <Typography variant="labelSmall" style={[styles.count, { color: onPanel }]}>
            {`${twoDigits(index + 1)} / ${twoDigits(LIBRARIES.length)}`}
          </Typography>
          <Typography variant="labelSmall" style={[styles.kind, { color: onPanel }]}>
            {library.group === 'core' ? 'THE CORE' : 'MORE'}
          </Typography>
        </Row>

        <View style={[styles.stage, { height: STAGE_HEIGHT * Math.max(1, fontScale) }]}>
          {/* Two slabs that never move. They make the front one read as the
              top of a stack. */}
          <View
            style={[styles.backSlab, styles.farSlab, SLAB_SHAPE, { backgroundColor: panelShade }]}
          />
          <View
            style={[styles.backSlab, styles.nearSlab, SLAB_SHAPE, { backgroundColor: accentSide }]}
          />
          <Presence>
            <Motion.View
              key={library.name}
              initial={moved ? { opacity: 0, translateY: 36, scale: 0.97 } : false}
              animate={{ opacity: 1, translateY: 0, scale: 1 }}
              exit={{ opacity: 0, translateY: -STACK_STEP * 2, scale: 0.92 }}
              transition="slide"
              style={styles.frontSlab}
            >
              <DepthLayer cut={SLAB_CUT} depth={DEPTH.tile} color={accentSide} />
              <View
                style={[styles.slabFace, SLAB_SHAPE, { backgroundColor: theme.colors.surface }]}
              >
                <Slide {...library} />
              </View>
            </Motion.View>
          </Presence>
        </View>

        <View style={[styles.track, { backgroundColor: panelShade }]}>
          {running ? (
            <Motion.View
              key={library.name}
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition="timer"
              style={[styles.fill, { backgroundColor: accentSide }]}
            />
          ) : null}
        </View>

        <Row gap="sm" wrap>
          {LIBRARIES.map(({ name, mark, icon }, tab) => {
            const current = tab === index
            return (
              <Pressable
                key={name}
                accessibilityRole="button"
                aria-label={`Show ${name}`}
                aria-current={current}
                onPress={() => {
                  setMoved(true)
                  setIndex(tab)
                }}
              >
                {current ? (
                  <DepthLayer cut={CUT.button} depth={DEPTH.tile} color={accentSide} />
                ) : null}
                <View
                  style={[
                    styles.tab,
                    TAB_SHAPE,
                    { backgroundColor: theme.colors.surface },
                    current ? undefined : styles.restingTab,
                  ]}
                >
                  <Mark mark={mark} icon={icon} size={TAB_MARK_SIZE} />
                </View>
              </Pressable>
            )
          })}
        </Row>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  panel: {
    padding: 28,
    gap: 16,
  },
  count: {
    fontFamily: MONO_FONT,
    letterSpacing: 1,
  },
  kind: {
    letterSpacing: 2,
  },
  stage: {
    paddingTop: STACK_STEP * 2,
  },
  backSlab: {
    position: 'absolute',
    height: 80,
  },
  farSlab: {
    top: 0,
    left: 24,
    right: 24,
  },
  nearSlab: {
    top: STACK_STEP,
    left: 12,
    right: 12,
  },
  frontSlab: {
    position: 'absolute',
    top: STACK_STEP * 2,
    right: 0,
    bottom: 0,
    left: 0,
  },
  slabFace: {
    flex: 1,
  },
  name: {
    fontWeight: '800',
  },
  mono: {
    fontFamily: MONO_FONT,
  },
  track: {
    height: 4,
  },
  // The fill grows from the start edge.
  fill: {
    flex: 1,
    transformOrigin: 'left',
  },
  tab: {
    width: TAB_SIZE,
    height: TAB_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  restingTab: {
    opacity: 0.6,
  },
})
