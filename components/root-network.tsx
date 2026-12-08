import { Typography } from '@rootnative/components'
import { Motion, useAnimation, useInterpolatedStyle, useInView } from '@rootnative/inertia'
import {
  createAnimatedComponent,
  useAnimatedProps,
  type SharedValue,
} from '@rootnative/inertia/reanimated'
import { MotionPath } from '@rootnative/inertia-svg'
import { useEffect, useRef, useState } from 'react'
import { StyleSheet, View, type LayoutChangeEvent, type ViewInstance } from 'react-native'
import Svg, { Circle, G, Image as SvgImage, Path } from 'react-native-svg'

import { useGround } from '../lib/accent'
import { LIBRARIES, type Library } from '../lib/libraries'
import {
  ENTRANCE,
  ENTRANCE_MARKER,
  GROW,
  GROWTH_START,
  HOVER,
  POP,
  ROOTS_MARKER,
} from '../lib/motion'
import { useOnScreen } from '../lib/use-on-screen'
import { MONO_FONT } from '../lib/typography'
import { wordmarkGeometry, type WordmarkSize } from './wordmark'

/**
 * `wide` spreads the projects across the soil and scales with its box. `tall`
 * hangs them down a taproot at the left, in points, for a phone or a tablet.
 */
export type NetworkLayout = 'wide' | 'tall'

/** The design box of the wide layout: the width of the page content, and the depth of the soil. */
export const WIDE = { width: 1120, height: 600 }

/** Where the taproot leaves the network at the bottom, so the layers below can carry it on. */
export const TAPROOT_X = { wide: 1040 / WIDE.width, tall: 24 }

const TALL_HEIGHT = 640

/** A project on the network: its centre, its radius, and the node it hangs from. */
type Node = { name: string; x: number; y: number; r: number; parent?: string }

/**
 * The wide network. The four core projects, in the order of the site, hang
 * from the main roots under the i. The other three hang from the core project
 * they work with, and the taproot goes down from the last core project.
 */
const WIDE_NODES: Node[] = [
  { name: 'web', x: 300, y: 200, r: 46 },
  { name: 'ui', x: 590, y: 260, r: 46 },
  { name: 'inertia', x: 860, y: 220, r: 46 },
  { name: 'impulse', x: 1060, y: 160, r: 46 },
  { name: 'devhub', x: 130, y: 400, r: 32, parent: 'web' },
  { name: 'loupe', x: 450, y: 430, r: 32, parent: 'ui' },
  { name: 'game-engine', x: 760, y: 440, r: 32, parent: 'inertia' },
]

const T = TAPROOT_X.tall
const CHILD_X = 92
const TALL_NODES: Node[] = [
  { name: 'web', x: T, y: 74, r: 28 },
  { name: 'devhub', x: CHILD_X, y: 150, r: 19, parent: 'web' },
  { name: 'ui', x: T, y: 236, r: 28 },
  { name: 'loupe', x: CHILD_X, y: 312, r: 19, parent: 'ui' },
  { name: 'inertia', x: T, y: 398, r: 28 },
  { name: 'game-engine', x: CHILD_X, y: 474, r: 19, parent: 'inertia' },
  { name: 'impulse', x: T, y: 560, r: 28 },
]

/** The roots of the wide network that don't start under the i: from a core node to a side node, and the taproot. */
const WIDE_SIDE_ROOTS = [
  'M300 200 C230 260 170 320 130 400',
  'M590 260 C540 330 490 380 450 430',
  'M826 252 C784 300 770 380 760 440',
]
// From the right side of impulse, so it passes its label, then down to the layers.
const WIDE_TAPROOT = 'M1098 186 C1112 250 1100 330 1075 420 C1055 490 1040 540 1040 600'

/** Dashed threads between neighbours: the projects work together, not only through the core. */
const WIDE_THREADS = [
  'M130 400 C250 460 360 460 450 430',
  'M450 430 C560 480 660 480 760 440',
  'M300 200 C400 250 500 260 590 260',
  'M590 260 C690 240 780 220 860 220',
  'M860 220 C940 190 1000 170 1060 160',
  'M760 440 C780 500 800 560 810 600',
  'M130 400 C80 380 40 390 0 410',
  'M300 200 C220 170 120 160 0 175',
]
const TALL_THREADS = [
  `M${CHILD_X} 150 C${CHILD_X + 40} 210 ${CHILD_X + 40} 260 ${CHILD_X} 312 C${CHILD_X + 40} 370 ${CHILD_X + 40} 420 ${CHILD_X} 474`,
  `M${CHILD_X} 474 C${CHILD_X + 20} 540 ${CHILD_X + 60} 600 ${CHILD_X + 70} ${TALL_HEIGHT}`,
]

/**
 * When each part of the network starts, in milliseconds after the main roots
 * start. A main root is at its node before its curve ends, so the node pops
 * while the tip still moves.
 */
const SCHEDULE = {
  wide: { firstNode: 750, nextNode: 110, sideNode: 800 },
  tall: { firstNode: 300, nextNode: 220, sideNode: 600 },
} as const
/** A side root starts a moment after the node it hangs from. */
const SIDE_ROOT_AFTER = 120
/** The name of a node comes in a moment after the node. */
const LABEL_AFTER = 150
const HAIR_ROOT_STAGGER = 45
/**
 * When the taproot of the network is at the bottom of the soil, in
 * milliseconds from the mount. The first layer below starts its own taproot
 * no sooner, also when a high screen shows that layer at the load.
 */
export const TAPROOT_ARRIVES = {
  wide: GROWTH_START + SCHEDULE.wide.firstNode + 3 * SCHEDULE.wide.nextNode + 900,
  tall: GROWTH_START + SCHEDULE.tall.firstNode + 900,
}

/** After this time the network is at rest: a part that mounts later doesn't grow again. */
const GROWN_AFTER = GROWTH_START + 4000

/** A node waits for most of itself to be in view. It goes past its size, as `pop` does. */
const NODE_IN_VIEW = { amount: 0.6, transition: 'pop' } as const
/** Under the pointer a node is this much larger, and its root this much thicker. */
const NODE_HOVER_SCALE = 1.1
const ROOT_HOVER_WIDTH = 1.35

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
  /** A `MotionPath` doesn't take the stroke of the group around it. */
  stroke: string
  strokeWidth: number
  opacity: number
  delay: number
  /** The network is at rest, so this root mounts at its full length. */
  grown: boolean
  /** The pointer is on the node of this root. */
  active?: boolean
}

/** One root that grows from its start to its tip. It is thicker while the pointer is on its node. */
function Root({ d, stroke, strokeWidth, opacity, delay, grown, active = false }: RootProps) {
  const length = pathLength(d)
  return (
    <MotionPath
      d={d}
      stroke={stroke}
      strokeWidth={strokeWidth}
      opacity={opacity}
      // The gap is longer than the path, so a round cap of the next dash
      // never shows as a dot at the tip.
      strokeDasharray={[length, length * 2]}
      initial={grown ? false : { strokeDashoffset: length }}
      animate={{
        strokeDashoffset: 0,
        strokeWidth: active ? strokeWidth * ROOT_HOVER_WIDTH : strokeWidth,
        opacity: active ? 1 : opacity,
      }}
      transition={{ strokeDashoffset: { ...GROW, delay }, strokeWidth: HOVER, opacity: HOVER }}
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
    strokeDashoffset: -flow.value * THREAD_STEP,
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

interface NetworkNodeProps {
  node: Node
  wide: boolean
  /** The size of the art board of the network. */
  width: number
  height: number
  /** When the root of the node gets to it, in milliseconds from the mount. */
  delay: number
  /** The network is at rest, so the node mounts with no wait for its root. */
  grown: boolean
  /** The pointer is on this node. */
  active: boolean
  onHover: (name: string | null) => void
}

/**
 * A project on the network, and its name. Three layers, each with a transform
 * of its own: the node waits for the visitor to scroll to it, then for its
 * root to get to it, and it grows under the pointer.
 */
function NetworkNode({
  node,
  wide,
  width,
  height,
  delay,
  grown,
  active,
  onHover,
}: NetworkNodeProps) {
  const ground = useGround()
  const { name, x, y, r } = node
  const library = LIBRARIES.find((entry) => entry.name === name) as Library
  const ref = useRef<ViewInstance>(null)
  const seen = useInView(ref, NODE_IN_VIEW)
  const nodeSeen = useInterpolatedStyle(
    seen,
    { opacity: [0, 1], scale: [0.6, 1] },
    { extrapolate: 'extend' },
  )
  const labelSeen = useInterpolatedStyle(seen, { opacity: [0, 1] })
  // The box of the node: its circle, the ring around it, and the stroke of the ring.
  const half = r + (wide ? 8 : 6) + 1

  return (
    <>
      <Motion.View
        ref={ref}
        dataSet={ENTRANCE_MARKER}
        onPointerEnter={() => onHover(name)}
        onPointerLeave={() => onHover(null)}
        style={[
          styles.node,
          wide
            ? {
                left: `${((x - half) / width) * 100}%`,
                top: `${((y - half) / height) * 100}%`,
                width: `${((half * 2) / width) * 100}%`,
              }
            : { left: x - half, top: y - half, width: half * 2 },
          nodeSeen,
        ]}
      >
        <Motion.View
          initial={grown ? false : { opacity: 0, scale: 0.6 }}
          animate={{ opacity: 1, scale: 1 }}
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
          of the static export (React error #418). */}
      <Motion.View
        dataSet={ENTRANCE_MARKER}
        style={[
          styles.label,
          wide
            ? [
                styles.labelWide,
                {
                  left: `${(x / width) * 100}%` as const,
                  top: `${((y + r + 14) / height) * 100}%` as const,
                },
              ]
            : { left: x + r + 16, top: y - 19 },
          labelSeen,
        ]}
      >
        <Motion.View
          initial={grown ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ ...ENTRANCE, delay: delay + LABEL_AFTER }}
          style={wide ? styles.labelCentre : undefined}
        >
          <Typography variant="titleSmall" style={[styles.name, { color: ground.onSoil }]}>
            {name}
          </Typography>
          <Typography variant="labelSmall" style={[styles.kind, { color: ground.onSoilMuted }]}>
            {library.kind.toUpperCase()}
          </Typography>
        </Motion.View>
      </Motion.View>
    </>
  )
}

interface RootNetworkProps {
  layout: NetworkLayout
  /** The size of the wordmark above, so the main roots start under its i. */
  wordmark: WordmarkSize
}

/**
 * The projects as a root system under the wordmark. Decoration that repeats
 * the layers below, so it is hidden from a screen reader; the layers have the
 * names, the text and the links.
 */
export function RootNetwork({ layout, wordmark }: RootNetworkProps) {
  const ground = useGround()
  const [grown, setGrown] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setGrown(true), GROWN_AFTER)
    return () => clearTimeout(timer)
  }, [])
  const [hovered, setHovered] = useState<string | null>(null)
  // The dashes of the threads move only while the network is on the screen.
  // At the end of a run the pattern is where it started, so a stop shows no jump.
  const boxRef = useRef<ViewInstance>(null)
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
  const nodes = wide ? WIDE_NODES : TALL_NODES
  const at = Object.fromEntries(nodes.map((node) => [node.name, node]))

  // A main root leaves the i straight down, then bends toward its node.
  const mainRoots = wide
    ? nodes
        .filter((node) => !node.parent)
        .map(({ x, y, r }) => `M${ox} 0 C${ox} 70 ${x + (ox - x) * 0.35} ${y - 90} ${x} ${y - r}`)
    : [`M${ox} 0 C${ox} 40 ${T} 10 ${T} 46`, `M${T} 74 L${T} ${TALL_HEIGHT}`]
  const sideRoots = wide
    ? WIDE_SIDE_ROOTS
    : nodes
        .filter((node) => node.parent)
        .map(({ x, y, r, parent }) => {
          const from = at[parent as string] as Node
          return `M${from.x} ${from.y} C${from.x + 10} ${from.y + 30} ${x - 40} ${y} ${x - r} ${y}`
        })

  // A core node pops when its main root gets to it, and a side node after
  // its side root, which starts at the core node it hangs from.
  const schedule = SCHEDULE[layout]
  const coreNames = nodes.filter((node) => !node.parent).map((node) => node.name)
  const popDelay = ({ name, parent }: Node): number =>
    parent
      ? popDelay(at[parent] as Node) + schedule.sideNode
      : GROWTH_START + schedule.firstNode + coreNames.indexOf(name) * schedule.nextNode
  const sideNodes = nodes.filter((node) => node.parent)
  const lastPop = Math.max(...nodes.map(popDelay))

  return (
    <View
      ref={boxRef}
      aria-hidden
      dataSet={ROOTS_MARKER}
      onLayout={
        wide
          ? undefined
          : (event: LayoutChangeEvent) => setTallWidth(event.nativeEvent.layout.width)
      }
      style={
        wide ? [styles.box, { aspectRatio: WIDE.width / WIDE.height }] : [styles.box, { height }]
      }
    >
      {/* The threads fade in as one layer. A dash pattern of their own means
          they can't grow by a stroke offset as the roots do. */}
      <Motion.View
        key={`threads-${layout}`}
        initial={grown ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ ...ENTRANCE, delay: lastPop + 200 }}
        style={styles.layer}
      >
        <Svg width="100%" height="100%" viewBox={`0 0 ${width} ${height}`}>
          <G stroke={ground.root} fill="none" strokeLinecap="round">
            {(wide ? WIDE_THREADS : TALL_THREADS).map((d) => (
              <Thread key={d} d={d} flow={flow} />
            ))}
          </G>
        </Svg>
      </Motion.View>

      {/* Each root has its path as its key: a new path, at a new width or in
          the other layout, is a new root. */}
      <Svg width="100%" height="100%" viewBox={`0 0 ${width} ${height}`}>
        <G fill="none" strokeLinecap="round">
          {mark.groundLetters.map((x, index) => {
            const d = hairRoot(x * toWidth, index)
            return (
              <Root
                key={d}
                d={d}
                stroke={ground.root}
                strokeWidth={2.5}
                opacity={0.55}
                delay={GROWTH_START + index * HAIR_ROOT_STAGGER}
                grown={grown}
              />
            )
          })}
          {mainRoots.map((d, index) => (
            <Root
              key={d}
              d={d}
              stroke={ground.root}
              strokeWidth={wide ? 8 : 6}
              opacity={0.92}
              // The taproot of the tall layout starts at the first node.
              delay={GROWTH_START + (wide ? 0 : index * schedule.firstNode)}
              grown={grown}
              // In the tall layout the core nodes are all on one taproot.
              active={wide && hovered === coreNames[index]}
            />
          ))}
          {sideRoots.map((d, index) => (
            <Root
              key={d}
              d={d}
              stroke={ground.root}
              strokeWidth={wide ? 4 : 3}
              opacity={0.92}
              delay={
                popDelay(at[(sideNodes[index] as Node).parent as string] as Node) + SIDE_ROOT_AFTER
              }
              grown={grown}
              active={hovered === sideNodes[index]?.name}
            />
          ))}
          {wide ? (
            <Root
              d={WIDE_TAPROOT}
              stroke={ground.root}
              strokeWidth={9}
              opacity={0.92}
              delay={popDelay(at.impulse as Node) + SIDE_ROOT_AFTER}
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
          delay={popDelay(node)}
          grown={grown}
          active={hovered === node.name}
          onHover={setHovered}
        />
      ))}
    </View>
  )
}

/** The width of a centred label in the wide layout. */
const LABEL_WIDTH = 160

const styles = StyleSheet.create({
  box: {
    width: '100%',
  },
  layer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  node: {
    position: 'absolute',
    aspectRatio: 1,
  },
  fill: {
    flex: 1,
  },
  label: {
    position: 'absolute',
  },
  labelWide: {
    width: LABEL_WIDTH,
    marginLeft: -LABEL_WIDTH / 2,
  },
  labelCentre: {
    alignItems: 'center',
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
