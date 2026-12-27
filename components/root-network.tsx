import { Column, Typography } from '@rootnative/components'
import { breakpoints } from '@rootnative/core'
import {
  Motion,
  Presence,
  useAnimation,
  useInterpolatedStyle,
  useInView,
  useShouldReduceMotion,
} from '@rootnative/inertia'
import {
  createAnimatedComponent,
  useAnimatedProps,
  type SharedValue,
} from '@rootnative/inertia/reanimated'
import { MotionPath } from '@rootnative/inertia-svg'
import { Link } from 'expo-router'
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import {
  Platform,
  Pressable,
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type ViewInstance,
} from 'react-native'
import Svg, { Circle, G, Image as SvgImage, Path } from 'react-native-svg'

import { useGround } from '../lib/accent'
import { LIBRARIES, type Library } from '../lib/libraries'
import { DASH_STEP, ENTRANCE, ENTRANCE_MARKER, HOVER, POP, ROOT, ROOTS_START } from '../lib/motion'
import { useFirstSeen, useOnScreen } from '../lib/use-on-screen'
import { MONO_FONT } from '../lib/typography'
import { wordmarkGeometry, type WordmarkSize } from './wordmark'

/**
 * `wide` spreads the projects across the soil and scales with its box. `tall`
 * hangs them on a taproot that swings from side to side, in points, for a
 * phone or a tablet.
 */
export type NetworkLayout = 'wide' | 'tall'

/** The design box of the wide layout: the width of the page content, and the depth of the soil. */
export const WIDE = { width: 1120, height: 600 }

/**
 * Where the taproot leaves the network at the bottom, so the layers below can
 * carry it on. On a phone it is near the left edge of the content, so the
 * cards of the layers get most of the width.
 */
export const TAPROOT_X = { wide: 1040 / WIDE.width, tall: 4 }

/**
 * A project on the network: its centre, its radius, and the node it hangs from.
 * `tip` is the edge of the node that its hover card lines up with, to keep the
 * card on the screen and off the other nodes. Without it the card is centred.
 */
type Node = {
  name: string
  x: number
  y: number
  r: number
  parent?: string
  tip?: 'left' | 'right'
}

/**
 * The wide network. The four core projects, in the order of the site, hang
 * from the main roots under the i. The other four hang from the core project
 * they work with, and the taproot goes down from the last core project.
 */
const WIDE_NODES: Node[] = [
  { name: 'web', x: 300, y: 200, r: 46 },
  { name: 'ui', x: 590, y: 260, r: 46 },
  { name: 'inertia', x: 860, y: 220, r: 46, tip: 'right' },
  // Far enough in that its name stays clear of the depth gauge at 840 wide.
  { name: 'impulse', x: 1020, y: 160, r: 46, tip: 'right' },
  { name: 'devhub', x: 130, y: 400, r: 32, parent: 'web', tip: 'left' },
  { name: 'loupe', x: 450, y: 430, r: 32, parent: 'ui', tip: 'right' },
  { name: 'game-engine', x: 760, y: 440, r: 32, parent: 'inertia' },
  { name: 'deadwood', x: 920, y: 400, r: 32, parent: 'impulse' },
]

/**
 * The tall network, in points. The taproot swings from one side to the other:
 * each core project is at a bend, on the other side from the one before, and
 * the project that hangs from it is a little lower and further in. A name is
 * on the inner side of its node, and the taproot crosses under the name of the
 * side project.
 */
const TALL = {
  /** The left side: a node with its ring keeps clear of the edge of the screen. */
  left: 24,
  /** The right side is this far from the right edge, clear of the depth gauge, and no further right than `maxRight` on a tablet. */
  rightInset: 48,
  maxRight: 400,
  /** The first core project, and the distance from one core project to the next. */
  top: 74,
  pitch: 176,
  coreRadius: 28,
  /** Where a side project is from its core project. */
  side: { dx: 68, dy: 76, radius: 19 },
  /** How far under a core project the taproot crosses: under the side project and its name. */
  cross: 118,
  /** How far the crossing bends before it goes straight. */
  bend: 40,
  /** From the last core project to the bottom of the network. */
  bottom: 124,
}

/** The core projects from the top, and the project that hangs from each. */
const TALL_CORE: { name: string; side?: string }[] = [
  { name: 'web', side: 'devhub' },
  { name: 'ui', side: 'loupe' },
  { name: 'inertia', side: 'game-engine' },
  { name: 'impulse', side: 'deadwood' },
]

const TALL_HEIGHT = TALL.top + (TALL_CORE.length - 1) * TALL.pitch + TALL.bottom

/**
 * The nodes of the tall network in a box of this width. The first core
 * project is on the right, under the i, and the last one is on the left, where
 * the taproot goes on to the layers below.
 */
function tallNodes(width: number): Node[] {
  const right = Math.min(width - TALL.rightInset, TALL.maxRight)
  return TALL_CORE.flatMap(({ name, side }, index) => {
    const onRight = index % 2 === 0
    const x = onRight ? right : TALL.left
    const y = TALL.top + index * TALL.pitch
    const tip = onRight ? 'right' : 'left'
    const core: Node = { name, x, y, r: TALL.coreRadius, tip }
    if (!side) {
      return [core]
    }
    const inward = onRight ? -1 : 1
    return [
      core,
      {
        name: side,
        x: x + inward * TALL.side.dx,
        y: y + TALL.side.dy,
        r: TALL.side.radius,
        parent: name,
        tip,
      },
    ]
  })
}

/**
 * The taproot of the tall network in pieces: from the i to the first core
 * node, from each core node to the next, and from the last one to the bottom.
 * A piece grows after the node above it pops. Between two core nodes it goes
 * down, crosses under the side project, and goes down into the next node.
 */
function tallTaproot(ox: number, cores: Node[]): string[] {
  const first = cores[0] as Node
  const last = cores[cores.length - 1] as Node
  const crossings = cores.slice(1).map((to, index) => {
    const from = cores[index] as Node
    const y = from.y + TALL.cross
    const way = Math.sign(to.x - from.x)
    const middle = (from.x + to.x) / 2
    return (
      `M${from.x} ${from.y + from.r} C${from.x} ${y} ${from.x + way * TALL.bend} ${y} ${middle} ${y} ` +
      `C${to.x - way * TALL.bend} ${y} ${to.x} ${y} ${to.x} ${to.y - to.r}`
    )
  })
  return [
    `M${ox} 0 C${ox} 24 ${first.x} 20 ${first.x} ${first.y - first.r}`,
    ...crossings,
    // The last piece bends to where the taproot of the layers below is.
    `M${last.x} ${last.y + last.r} C${last.x} ${TALL_HEIGHT - 20} ${TAPROOT_X.tall} ${TALL_HEIGHT - 30} ${TAPROOT_X.tall} ${TALL_HEIGHT}`,
  ]
}

/** The roots of the wide network that don't start under the i: from a core node to a side node, and the taproot. */
const WIDE_SIDE_ROOTS = [
  'M300 200 C230 260 170 320 130 400',
  'M590 260 C540 330 490 380 450 430',
  'M826 252 C784 300 770 380 760 440',
  'M984 192 C950 250 930 320 920 400',
]
// From the right side of impulse, so it passes its label, then down to the layers.
const WIDE_TAPROOT = 'M1058 186 C1080 250 1074 330 1060 420 C1048 490 1040 540 1040 600'

/** Dashed threads between neighbours: the projects work together, not only through the core. */
const WIDE_THREADS = [
  'M130 400 C250 460 360 460 450 430',
  'M450 430 C560 480 660 480 760 440',
  'M300 200 C400 250 500 260 590 260',
  'M590 260 C690 240 780 220 860 220',
  'M860 220 C920 196 975 174 1020 160',
  'M760 440 C780 500 800 560 810 600',
  'M760 440 C820 465 870 450 920 400',
  'M130 400 C80 380 40 390 0 410',
  'M300 200 C220 170 120 160 0 175',
]
/**
 * The threads of the tall network. A name is on the inner side of its node,
 * so a thread keeps to the outer side: from loupe down the left edge to
 * impulse, and from game-engine down to the bottom.
 */
function tallThreads(at: Record<string, Node>): string[] {
  const { loupe, impulse } = at as Record<'loupe' | 'impulse', Node>
  const games = at['game-engine'] as Node
  const edge = TALL.left - 14
  // Under inertia, so the thread stays clear of the name of deadwood at 320 wide.
  const out = games.x + TALL.side.dx
  return [
    `M${loupe.x} ${loupe.y + loupe.r} C${loupe.x - 30} ${loupe.y + 70} ${edge} ${loupe.y + 70} ${edge} ${loupe.y + 140} ` +
      `C${edge} ${impulse.y - 90} ${impulse.x} ${impulse.y - 70} ${impulse.x} ${impulse.y - impulse.r}`,
    `M${games.x} ${games.y + games.r} C${games.x} ${games.y + 70} ${out} ${TALL_HEIGHT - 60} ${out} ${TALL_HEIGHT}`,
  ]
}

/**
 * When each node pops, in milliseconds after the main roots start, and how
 * long a main root and a side root grow. A root is at its node before its
 * curve ends, so the node pops while the tip still moves.
 */
const SCHEDULE = {
  wide: { firstNode: 1400, nextNode: 160, sideNode: 1050, mainRoot: 2000, sideRoot: 1400 },
  // The pieces of the tall taproot grow one after the other, so each one is
  // quicker. A piece starts at the node above, as a side root does.
  tall: { firstNode: 680, nextNode: 760, sideNode: 760, mainRoot: 900, sideRoot: 900 },
} as const
/** A side root starts a moment after the node it hangs from. */
const SIDE_ROOT_AFTER = 120
/** The name of a node comes in a moment after the node. */
const LABEL_AFTER = 150
const HAIR_ROOT_STAGGER = 45
/**
 * When the taproot of the network is at the bottom of the soil, in
 * milliseconds after the main roots start.
 */
const TAPROOT_ARRIVES = {
  wide: SCHEDULE.wide.firstNode + 3 * SCHEDULE.wide.nextNode + SIDE_ROOT_AFTER + 1400,
  tall:
    SCHEDULE.tall.firstNode +
    (TALL_CORE.length - 1) * SCHEDULE.tall.nextNode +
    SIDE_ROOT_AFTER +
    600,
}

/** This long after the main roots start, the network is at rest: a part that mounts later doesn't grow again. */
const GROWN_AFTER = 5000

/**
 * The network grows when this share of it is in view. On a laptop and on a
 * phone the first screen ends just below the grass, so a network that grows at
 * the load is complete before the visitor scrolls to it.
 */
const NETWORK_IN_VIEW = 0.25
/** Until then a main root shows this much of its length, as a hint to scroll. */
const HINT_LENGTH = 110

/** A node waits for most of itself to be in view. It goes past its size, as `pop` does. */
const NODE_IN_VIEW = { amount: 0.6, transition: 'pop' } as const
/** Under the pointer a node is this much larger, and its root this much thicker. */
const NODE_HOVER_SCALE = 1.1
const ROOT_HOVER_WIDTH = 1.35

/** The width of the card of a node, and the gap between the two. */
const TIP_WIDTH = 236
const TIP_GAP = 10
/** The card is above its node when the screen has this much space there. */
const TIP_SPACE = 104
/** How far a card beside its node starts above the middle of the node. */
const TIP_RISE = 62
/** How far the card moves as it fades in. */
const TIP_TRAVEL = 6

/** The dash and the gap of a thread, and their sum: one step of the pattern. */
const THREAD_DASH = [3, 6]
const THREAD_STEP = 9

/** A path with animated props, for a root or a thread that a shared value drives. */
export const AnimatedPath = createAnimatedComponent(Path)

/**
 * The length of a path of `M`, `C` and `L` commands, a little long. A root
 * grows with a dash of this length that slides along it.
 */
export function pathLength(d: string): number {
  const tokens = d.match(/[MCL]|-?\d*\.?\d+/g) ?? []
  let length = 0
  let from: [number, number] = [0, 0]
  let command = 'M'
  let index = 0
  const point = (): [number, number] => {
    const x = Number(tokens[index])
    const y = Number(tokens[index + 1])
    index += 2
    return [x, y]
  }
  while (index < tokens.length) {
    const token = tokens[index] as string
    if (/[MCL]/.test(token)) {
      command = token
      index += 1
      continue
    }
    if (command === 'C') {
      const [a, b, to] = [point(), point(), point()]
      let last = from
      for (let step = 1; step <= 24; step++) {
        const t = step / 24
        const s = 1 - t
        const at = ([0, 1] as const).map(
          (axis) =>
            s * s * s * from[axis] +
            3 * s * s * t * a[axis] +
            3 * s * t * t * b[axis] +
            t * t * t * to[axis],
        ) as [number, number]
        length += Math.sqrt((at[0] - last[0]) ** 2 + (at[1] - last[1]) ** 2)
        last = at
      }
      from = to
    } else {
      const to = point()
      if (command === 'L') {
        length += Math.sqrt((to[0] - from[0]) ** 2 + (to[1] - from[1]) ** 2)
      }
      from = to
    }
  }
  return Math.ceil(length) + 2
}

interface RootProps {
  d: string
  strokeWidth: number
  opacity: number
  /** How much of the root shows now. The rest waits. */
  shown: number
  delay: number
  duration: number
  /** The network is at rest, so this root mounts at its full length. */
  grown: boolean
  /** The pointer is on the node of this root. */
  active?: boolean
}

/** One root that grows from its start to its tip. It is thicker while the pointer is on its node. */
function Root({
  d,
  strokeWidth,
  opacity,
  shown,
  delay,
  duration,
  grown,
  active = false,
}: RootProps) {
  const length = pathLength(d)
  return (
    <MotionPath
      d={d}
      strokeWidth={strokeWidth}
      opacity={opacity}
      // The gap is longer than the path, so a round cap of the next dash
      // never shows as a dot at the tip.
      strokeDasharray={[length, length * 2]}
      initial={grown ? false : { strokeDashoffset: length }}
      animate={{
        strokeDashoffset: Math.max(0, length - shown),
        strokeWidth: active ? strokeWidth * ROOT_HOVER_WIDTH : strokeWidth,
        opacity: active ? 1 : opacity,
      }}
      transition={{
        strokeDashoffset: { ...ROOT, duration, delay },
        strokeWidth: HOVER,
        opacity: HOVER,
      }}
    />
  )
}

/** A short hair root under a letter. The length and the bend vary by letter, so the row looks grown. */
function hairRoot(x: number, index: number) {
  const length = 30 + ((index * 37) % 34)
  const bend = (index % 2 ? 1 : -1) * (8 + ((index * 13) % 12))
  return `M${x} 0 C${x} ${length * 0.5} ${x + bend} ${length * 0.7} ${x + bend * 1.4} ${length}`
}

/** loupe has no brand mark: a magnifier inside the four corners of a scan frame. */
function LoupeIcon({ x, y, size, color }: { x: number; y: number; size: number; color: string }) {
  const s = size / 24
  return (
    <G
      transform={`translate(${x - size / 2} ${y - size / 2}) scale(${s})`}
      fill="none"
      stroke={color}
      strokeWidth={2}
    >
      <Path d="M3 8V3h5M16 3h5v5M21 16v5h-5M8 21H3v-5" />
      <Circle cx={11.5} cy={11.5} r={3.5} />
      <Path d="M14.2 14.2L17 17" />
    </G>
  )
}

/** A dashed thread between two projects. Its dashes move along it while `flow` runs from 0 to 1. */
function Thread({ d, flow }: { d: string; flow: SharedValue<number> }) {
  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: -Math.round((flow.value * THREAD_STEP) / DASH_STEP) * DASH_STEP,
  }))
  return (
    <AnimatedPath
      d={d}
      strokeWidth={1.2}
      strokeDasharray={THREAD_DASH}
      opacity={0.45}
      animatedProps={animatedProps}
    />
  )
}

/**
 * Where the card of a node is. With no space above, a core node has it below.
 * A side node has it beside, because the next layer would cover a card below.
 */
type TipPlace = 'above' | 'below' | 'besideLeft' | 'besideRight'

interface NodeTipProps {
  library: Library
  place: TipPlace
  align: Node['tip']
}

/**
 * What a project is, in one sentence, while the pointer or the focus is on its
 * node. It is in the link of the node: the pointer can move onto it, and a
 * press on it opens the project. The gap to the node is its padding, or the
 * pointer would leave the link on its way. The layers below have the same
 * facts, so a screen reader doesn't need it.
 */
function NodeTip({ library, place, align }: NodeTipProps) {
  const ground = useGround()
  const above = place === 'above'
  const beside = place === 'besideLeft' || place === 'besideRight'
  const hidden = { opacity: 0, translateY: above ? TIP_TRAVEL : -TIP_TRAVEL }
  return (
    <Motion.View
      aria-hidden
      initial={hidden}
      animate={{ opacity: 1, translateY: 0 }}
      exit={hidden}
      transition="hover"
      style={[styles.tip, TIP_PLACE[place], beside ? null : TIP_ALIGN[align ?? 'centre']]}
    >
      <Column
        gap="xs"
        px="md"
        py="sm"
        style={[styles.tipCard, { backgroundColor: ground.node, borderColor: ground.ring }]}
      >
        {/* Here the card can cover the name of the node. */}
        {above ? null : (
          <Typography variant="titleSmall" style={[styles.name, { color: ground.onSoil }]}>
            {library.name}
          </Typography>
        )}
        <Typography variant="bodyMedium" style={{ color: ground.onSoil }}>
          {library.tagline}
        </Typography>
        <Typography variant="labelLarge" style={{ color: ground.link }}>
          See details ↓
        </Typography>
      </Column>
    </Motion.View>
  )
}

type KeyModifiers = Pick<MouseEvent, 'metaKey' | 'ctrlKey' | 'shiftKey' | 'altKey'>

interface NetworkNodeProps {
  node: Node
  wide: boolean
  /** The size of the art board of the network. */
  width: number
  height: number
  /** The network grows. Before that the node is hidden. */
  growing: boolean
  /** When the root of the node gets to it, in milliseconds after `growing`. */
  delay: number
  /** The network is at rest, so the node mounts with no wait for its root. */
  grown: boolean
  /** The pointer or the keyboard focus is on this node. */
  active: boolean
  onActive: (name: string | null) => void
  onOpen: (name: string) => void
}

/**
 * A project on the network, and its name: a link to the card of the project.
 * Three layers, each with a transform of its own: the node waits for the
 * visitor to scroll to it, then for its root to get to it, and it grows under
 * the pointer.
 */
function NetworkNode({
  node,
  wide,
  width,
  height,
  growing,
  delay,
  grown,
  active,
  onActive,
  onOpen,
}: NetworkNodeProps) {
  const ground = useGround()
  const { name, x, y, r, parent, tip } = node
  const library = LIBRARIES.find((entry) => entry.name === name) as Library
  const ref = useRef<ViewInstance>(null)
  const seen = useInView(ref, NODE_IN_VIEW)
  const nodeSeen = useInterpolatedStyle(
    seen,
    { opacity: [0, 1], scale: [0.6, 1] },
    { extrapolate: 'extend' },
  )
  const labelSeen = useInterpolatedStyle(seen, { opacity: [0, 1] })
  // A node that is still hidden takes no pointer. It shows when it is in view
  // and its root is there, in either order.
  const inView = useFirstSeen(ref, NODE_IN_VIEW.amount) !== null
  const [popped, setPopped] = useState(grown)
  useEffect(() => {
    if (!growing) {
      return
    }
    const timer = setTimeout(() => setPopped(true), delay)
    return () => clearTimeout(timer)
  }, [growing, delay])
  // The box of the node: its circle, the ring around it, and the stroke of the ring.
  const half = r + (wide ? 8 : 6) + 1
  // In the tall layout a name is on the inner side of its node.
  const nameOnLeft = !wide && x > width / 2
  const [tipPlace, setTipPlace] = useState<TipPlace>('above')
  const activate = () => {
    const toRight = tip ? tip === 'left' : x < width / 2
    const noSpaceAbove = parent ? (toRight ? 'besideRight' : 'besideLeft') : 'below'
    ref.current?.measureInWindow((_x, top) => setTipPlace(top < TIP_SPACE ? noSpaceAbove : 'above'))
    onActive(name)
  }

  return (
    <Link
      href={`/#${name}`}
      asChild
      onPress={(event) => {
        // With a modifier key the browser opens the link in a new tab or window.
        const { metaKey, ctrlKey, shiftKey, altKey } = event as Partial<KeyModifiers>
        if (metaKey || ctrlKey || shiftKey || altKey) {
          return
        }
        event.preventDefault()
        onOpen(name)
      }}
    >
      <Pressable
        accessibilityLabel={`${name}: ${library.kind}`}
        onHoverIn={activate}
        onHoverOut={() => onActive(null)}
        onFocus={activate}
        onBlur={() => onActive(null)}
        pointerEvents={popped && inView ? 'auto' : 'none'}
        style={StyleSheet.flatten([
          styles.node,
          wide
            ? {
                left: `${((x - half) / width) * 100}%`,
                top: `${((y - half) / height) * 100}%`,
                width: `${((half * 2) / width) * 100}%`,
              }
            : { left: x - half, top: y - half, width: half * 2 },
          active && styles.nodeActive,
        ])}
      >
        <Motion.View ref={ref} dataSet={ENTRANCE_MARKER} style={[styles.fill, nodeSeen]}>
          <Motion.View
            initial={grown ? false : { opacity: 0, scale: 0.6 }}
            animate={growing ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.6 }}
            transition={{ ...POP, delay }}
            style={styles.fill}
          >
            <Motion.View
              animate={{ scale: active ? NODE_HOVER_SCALE : 1 }}
              transition="hover"
              style={styles.fill}
            >
              <Svg
                width="100%"
                height="100%"
                viewBox={`${x - half} ${y - half} ${half * 2} ${half * 2}`}
              >
                <Circle
                  cx={x}
                  cy={y}
                  r={r + (wide ? 8 : 6)}
                  stroke={ground.ring}
                  opacity={0.4}
                  fill="none"
                />
                <Circle
                  cx={x}
                  cy={y}
                  r={r}
                  fill={ground.node}
                  stroke={ground.ring}
                  strokeWidth={r > 30 ? 3 : 2}
                />
                {library.mark ? (
                  <SvgImage
                    href={library.mark}
                    x={x - r * 0.575}
                    y={y - r * 0.575}
                    width={r * 1.15}
                    height={r * 1.15}
                  />
                ) : (
                  <LoupeIcon x={x} y={y} size={r * 1.1} color={ground.onSoil} />
                )}
              </Svg>
            </Motion.View>
          </Motion.View>
        </Motion.View>

        {/* The label is text over the art, not SVG text. Its size stays the
            same at any width, and on @rootnative/web 0.1.0 an SVG text makes the
            server write a style element inside the <svg>, which breaks hydration
            of the static export (React error #418). Its place is from the box of
            the node, and only its text takes the pointer. */}
        <Motion.View
          dataSet={ENTRANCE_MARKER}
          pointerEvents="box-none"
          style={[
            styles.label,
            wide
              ? [styles.labelWide, { top: `${((half + r + 14) / (half * 2)) * 100}%` as const }]
              : { [nameOnLeft ? 'right' : 'left']: half + r + 16, top: half - 19 },
            labelSeen,
          ]}
        >
          <Motion.View
            initial={grown ? false : { opacity: 0 }}
            animate={{ opacity: growing ? 1 : 0 }}
            transition={{ ...ENTRANCE, delay: delay + LABEL_AFTER }}
            pointerEvents="box-none"
            style={wide ? styles.labelCentre : nameOnLeft ? styles.labelEnd : styles.labelStart}
          >
            <Typography variant="titleSmall" style={[styles.name, { color: ground.onSoil }]}>
              {name}
            </Typography>
            <Typography variant="labelSmall" style={[styles.kind, { color: ground.onSoilMuted }]}>
              {library.kind.toUpperCase()}
            </Typography>
          </Motion.View>
        </Motion.View>

        <Presence>
          {active ? <NodeTip key="tip" library={library} place={tipPlace} align={tip} /> : null}
        </Presence>
      </Pressable>
    </Link>
  )
}

interface RootNetworkProps {
  layout: NetworkLayout
  /** The size of the wordmark above, so the main roots start under its i. */
  wordmark: WordmarkSize
  /** The taproot is at the bottom, where the layers below carry it on. */
  onTaprootGrown?: () => void
  /** A press on a node: shows the card of this project. */
  onOpenProject: (name: string) => void
}

/**
 * The projects as a root system under the wordmark. Each node is a link to the
 * card of its project in the layers below. The roots and the threads are
 * decoration, so a screen reader doesn't see them.
 */
export function RootNetwork({ layout, wordmark, onTaprootGrown, onOpenProject }: RootNetworkProps) {
  const ground = useGround()
  const boxRef = useRef<ViewInstance>(null)
  const seenAt = useFirstSeen(boxRef, NETWORK_IN_VIEW)
  // With reduced motion nothing grows, so there is nothing to wait for.
  const reduceMotion = useShouldReduceMotion()
  const growing = reduceMotion || seenAt !== null
  // The rest of the log drop, when the visitor sees the network before its end.
  const wait = Math.max(0, ROOTS_START - (seenAt ?? 0))
  const [grown, setGrown] = useState(false)
  const reportTaproot = useEffectEvent(() => onTaprootGrown?.())
  useEffect(() => {
    if (!growing) {
      return
    }
    const timers = [
      setTimeout(() => reportTaproot(), wait + TAPROOT_ARRIVES[layout]),
      setTimeout(() => setGrown(true), wait + GROWN_AFTER),
    ]
    return () => timers.forEach(clearTimeout)
  }, [growing, wait, layout])
  const [activeNode, setActiveNode] = useState<string | null>(null)
  // The card of a node can cover the node next to it, so Escape closes it.
  useEffect(() => {
    if (!activeNode || Platform.OS !== 'web') {
      return
    }
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setActiveNode(null)
      }
    }
    document.addEventListener('keydown', close)
    return () => document.removeEventListener('keydown', close)
  }, [activeNode])
  // The dashes of the threads move only while the network is on the screen.
  // At the end of a run the pattern is where it started, so a stop shows no jump.
  const flowing = useOnScreen(boxRef)
  const flow = useAnimation(flowing ? 1 : 0, flowing ? 'flow' : { type: 'no-animation' }, {
    from: 0,
  })
  // The tall layout is in points, so it needs its own width. A phone is the
  // first guess, for the static export and the first frame.
  const [tallWidth, setTallWidth] = useState(350)
  const mark = wordmarkGeometry(wordmark)
  const wide = layout === 'wide'
  const width = wide ? WIDE.width : tallWidth
  const height = wide ? WIDE.height : TALL_HEIGHT
  const toWidth = width / mark.width
  const ox = mark.leaf.x * toWidth
  const nodes = wide ? WIDE_NODES : tallNodes(width)
  const at = Object.fromEntries(nodes.map((node) => [node.name, node]))
  const cores = nodes.filter((node) => !node.parent)
  const sideNodes = nodes.filter((node) => node.parent)

  // A core node pops when its main root gets to it, and a side node after
  // its side root, which starts at the core node it hangs from.
  const schedule = SCHEDULE[layout]
  // The hint is the full first piece of the tall taproot, so a visitor who
  // comes later doesn't wait for it again.
  const hintLead = wide ? 0 : Math.min(schedule.firstNode, Math.max(0, (seenAt ?? 0) - ROOTS_START))
  const coreNames = cores.map((node) => node.name)
  const popDelay = ({ name, parent }: Node): number =>
    parent
      ? popDelay(at[parent] as Node) + schedule.sideNode
      : wait + schedule.firstNode - hintLead + coreNames.indexOf(name) * schedule.nextNode
  const lastPop = Math.max(...nodes.map(popDelay))

  // In the wide layout a main root leaves the i straight down, then bends
  // toward its node, and all of them grow at once. In the tall layout the main
  // roots are the pieces of the taproot, and each one waits for the node above
  // it. A main root is thicker while the pointer is on the node at its end.
  const mainRoots: { d: string; delay: number; node?: string; hint: number }[] = wide
    ? cores.map(({ name, x, y, r }) => ({
        d: `M${ox} 0 C${ox} 70 ${x + (ox - x) * 0.35} ${y - 90} ${x} ${y - r}`,
        delay: wait,
        node: name,
        hint: HINT_LENGTH,
      }))
    : tallTaproot(ox, cores).map((d, index) => {
        const above = cores[index - 1]
        return {
          d,
          delay: above ? popDelay(above) + SIDE_ROOT_AFTER : wait,
          node: cores[index]?.name,
          hint: above ? 0 : HINT_LENGTH,
        }
      })
  const sideRoots = wide
    ? WIDE_SIDE_ROOTS
    : sideNodes.map(({ x, y, r, parent }) => {
        const from = at[parent as string] as Node
        const way = Math.sign(x - from.x)
        return `M${from.x} ${from.y} C${from.x + way * 10} ${from.y + 30} ${x - way * 40} ${y} ${x - way * r} ${y}`
      })

  return (
    <View
      ref={boxRef}
      role="navigation"
      aria-label="Projects"
      onLayout={
        wide
          ? undefined
          : (event: LayoutChangeEvent) => setTallWidth(event.nativeEvent.layout.width)
      }
      style={[styles.box, wide ? styles.wideBox : styles.tallBox]}
    >
      {/* The threads fade in as one layer. A dash pattern of their own means
          they can't grow by a stroke offset as the roots do. */}
      <Motion.View
        key={`threads-${layout}`}
        aria-hidden
        initial={grown ? false : { opacity: 0 }}
        animate={{ opacity: growing ? 1 : 0 }}
        transition={{ ...ENTRANCE, delay: lastPop + 200 }}
        style={styles.layer}
      >
        <Svg width="100%" height="100%" viewBox={`0 0 ${width} ${height}`}>
          <G stroke={ground.root} fill="none" strokeLinecap="round">
            {(wide ? WIDE_THREADS : tallThreads(at)).map((d) => (
              <Thread key={d} d={d} flow={flow} />
            ))}
          </G>
        </Svg>
      </Motion.View>

      {/* Each root has its path as its key: a new path, at a new width or in
          the other layout, is a new root. */}
      <Svg aria-hidden width="100%" height="100%" viewBox={`0 0 ${width} ${height}`}>
        <G stroke={ground.root} fill="none" strokeLinecap="round">
          {mark.groundLetters.map((x, index) => {
            const d = hairRoot(x * toWidth, index)
            return (
              <Root
                key={d}
                d={d}
                strokeWidth={2.5}
                opacity={0.55}
                shown={Infinity}
                delay={ROOTS_START + index * HAIR_ROOT_STAGGER}
                duration={schedule.sideRoot}
                grown={grown}
              />
            )
          })}
          {mainRoots.map(({ d, delay, node, hint }) => (
            <Root
              key={d}
              d={d}
              strokeWidth={wide ? 8 : 6}
              opacity={0.92}
              shown={growing ? Infinity : hint}
              delay={growing ? delay : ROOTS_START}
              duration={schedule.mainRoot}
              grown={grown}
              active={node !== undefined && activeNode === node}
            />
          ))}
          {sideRoots.map((d, index) => (
            <Root
              key={d}
              d={d}
              strokeWidth={wide ? 4 : 3}
              opacity={0.92}
              shown={growing ? Infinity : 0}
              delay={
                popDelay(at[(sideNodes[index] as Node).parent as string] as Node) + SIDE_ROOT_AFTER
              }
              duration={schedule.sideRoot}
              grown={grown}
              active={activeNode === sideNodes[index]?.name}
            />
          ))}
          {wide ? (
            <Root
              d={WIDE_TAPROOT}
              strokeWidth={9}
              opacity={0.92}
              shown={growing ? Infinity : 0}
              delay={popDelay(at.impulse as Node) + SIDE_ROOT_AFTER}
              duration={schedule.mainRoot}
              grown={grown}
            />
          ) : null}
        </G>
      </Svg>

      {nodes.map((node) => (
        <NetworkNode
          key={`${layout}-${node.name}`}
          node={node}
          wide={wide}
          width={width}
          height={height}
          growing={growing}
          delay={reduceMotion ? 0 : popDelay(node)}
          grown={grown}
          active={activeNode === node.name}
          onActive={setActiveNode}
          onOpen={onOpenProject}
        />
      ))}
    </View>
  )
}

/** The width of the box of a label. The text in it can be shorter. */
const LABEL_WIDTH = 160

const styles = StyleSheet.create({
  box: {
    width: '100%',
  },
  wideBox: {
    aspectRatio: WIDE.width / WIDE.height,
  },
  // The static HTML has the tall layout at each width. From `expanded` up the
  // box takes the shape of the wide layout, and the tall art stays hidden: it
  // doesn't fit that box. The art waits for the script in both layouts, so a
  // visitor with the script sees no change.
  tallBox: {
    height: TALL_HEIGHT,
    unstable_minWidth: {
      [breakpoints.expanded]: {
        height: 'auto',
        aspectRatio: WIDE.width / WIDE.height,
        opacity: 0,
      },
    },
  },
  layer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  // The radius keeps the pointer area and the focus ring round.
  node: {
    position: 'absolute',
    aspectRatio: 1,
    borderRadius: 9999,
  },
  fill: {
    flex: 1,
  },
  // The card of a node is over the nodes that come after it.
  nodeActive: {
    zIndex: 1,
  },
  tip: {
    position: 'absolute',
    width: TIP_WIDTH,
  },
  tipCard: {
    borderWidth: 1,
  },
  label: {
    position: 'absolute',
    width: LABEL_WIDTH,
  },
  labelWide: {
    left: '50%',
    marginLeft: -LABEL_WIDTH / 2,
  },
  labelCentre: {
    alignItems: 'center',
  },
  labelStart: {
    alignItems: 'flex-start',
  },
  labelEnd: {
    alignItems: 'flex-end',
  },
  name: {
    fontWeight: '700',
  },
  kind: {
    fontFamily: MONO_FONT,
    letterSpacing: 1.5,
    fontSize: 10,
  },
})

const TIP_PLACE = StyleSheet.create({
  above: { bottom: '100%', paddingBottom: TIP_GAP },
  below: { top: '100%', paddingTop: TIP_GAP },
  besideLeft: {
    top: '50%',
    marginTop: -TIP_RISE,
    right: '100%',
    width: TIP_WIDTH + TIP_GAP,
    paddingRight: TIP_GAP,
  },
  besideRight: {
    top: '50%',
    marginTop: -TIP_RISE,
    left: '100%',
    width: TIP_WIDTH + TIP_GAP,
    paddingLeft: TIP_GAP,
  },
})

/** For a card above or below its node. */
const TIP_ALIGN = StyleSheet.create({
  left: { left: 0 },
  centre: { left: '50%', marginLeft: -TIP_WIDTH / 2 },
  right: { right: 0 },
})
