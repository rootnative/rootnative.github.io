import {
  cubicBezier,
  type NamedTransitions,
  type TimingTransition,
  type TransitionConfig,
} from '@rootnative/inertia'
import { ENTRANCE_ATTRIBUTE } from '@rootnative/inertia/static-export'

import { LOG_DROP } from './log-drop'

/**
 * The motion vocabulary of the site. `app/_layout.tsx` registers it on a
 * `MotionConfig`, so a component writes `transition="entrance"` and never
 * repeats a curve.
 *
 * The curves are the Material Design 3 easing tokens in the CSS form that
 * `cubicBezier` reads, because `lib/theme.ts` builds a Material Design 3
 * theme. Keep the two in agreement.
 */
export const TRANSITIONS = {
  /** Emphasised decelerate. For content that arrives on the screen. */
  entrance: {
    type: 'timing',
    duration: 520,
    easing: cubicBezier('cubic-bezier(0.05, 0.7, 0.1, 1)'),
  },
  /**
   * The clock of the log drop. Linear, because the physics run in
   * `lib/log-drop.ts` holds the curve, and as long as that run.
   */
  drop: {
    type: 'timing',
    duration: LOG_DROP.duration,
    easing: cubicBezier('linear'),
  },
  /** A stem, or the taproot of a layer, that grows: fast at first, slow at the tip. */
  grow: {
    type: 'timing',
    duration: 1400,
    easing: cubicBezier('cubic-bezier(0.2, 0.7, 0.2, 1)'),
  },
  /** A root of the network: an even speed, so a visitor can follow the tip. */
  root: {
    type: 'timing',
    duration: 2000,
    easing: cubicBezier('cubic-bezier(0.35, 0.15, 0.35, 1)'),
  },
  /** A node at the end of its root: it goes past its size, then back. */
  pop: {
    type: 'timing',
    duration: 500,
    easing: cubicBezier('cubic-bezier(0.3, 1.4, 0.5, 1)'),
  },
  /** The answer to the pointer: short, on the standard curve. */
  hover: {
    type: 'timing',
    duration: 200,
    easing: cubicBezier('cubic-bezier(0.2, 0, 0, 1)'),
  },
  /** The wheel of the sun and the moon: a slow half turn when the theme changes. */
  orbit: {
    type: 'timing',
    duration: 1100,
    easing: cubicBezier('cubic-bezier(0.4, 0, 0.2, 1)'),
  },
  /** The clock of what falls in a season: one fall from the sky to the ground, at one speed, with no end. */
  fall: {
    type: 'timing',
    duration: 14000,
    easing: cubicBezier('linear'),
    repeat: { count: 'infinite', alternate: false },
  },
  /** The clock of the new year fireworks: one show of all the bursts, at one speed, with no end. */
  fireworks: {
    type: 'timing',
    duration: 8000,
    easing: cubicBezier('linear'),
    repeat: { count: 'infinite', alternate: false },
  },
  /** The clock of an animal in the soil: one run along its burrow, at one speed, with no end. Each animal sets the time of its own run. */
  crawl: {
    type: 'timing',
    duration: 20000,
    easing: cubicBezier('linear'),
    repeat: { count: 'infinite', alternate: false },
  },
  /** The sapling in the wind: there and back, with no end. */
  sway: {
    type: 'timing',
    duration: 2600,
    easing: cubicBezier('ease-in-out'),
    repeat: { count: 'infinite', alternate: true },
  },
  /** The dashes of a thread: one step of the pattern in each run, at one speed, with no end. */
  flow: {
    type: 'timing',
    duration: 1600,
    easing: cubicBezier('linear'),
    repeat: { count: 'infinite', alternate: false },
  },
} satisfies NamedTransitions

/**
 * The entrance curve as a config, for a call site that adds its own delay.
 * Typed as the timing member, not the whole `TransitionConfig` union, so a
 * spread that adds `delay` still type-checks.
 */
export const ENTRANCE: TimingTransition = TRANSITIONS.entrance

/** The grow and pop curves as configs, for the same reason. */
export const GROW: TimingTransition = TRANSITIONS.grow
export const ROOT: TimingTransition = TRANSITIONS.root
export const POP: TimingTransition = TRANSITIONS.pop
export const HOVER: TimingTransition = TRANSITIONS.hover
export const CRAWL: TimingTransition = TRANSITIONS.crawl

/**
 * For a part that moves in a loop with no end. Safari paints a part with no
 * layer of its own together with the still art around it, in each frame.
 */
export const OWN_LAYER = { willChange: 'transform' } as const

/**
 * A slow dash moves by this part of a point, so the browser paints it only when
 * a visitor can see a change: a thread about 17 times in a second, not 60.
 */
export const DASH_STEP = 1 / 3

/**
 * The fade of the page colours when the theme changes: the standard curve, a
 * little slower than `hover`. This is the one curve that CSS runs and not
 * inertia: a change of the theme changes each coloured element in one render,
 * so `lib/theme-fade.ts` writes it as a CSS transition.
 */
export const THEME_FADE = { duration: 450, curve: 'cubic-bezier(0.2, 0, 0, 1)' }

/**
 * When the sapling starts to grow, in milliseconds from the mount of the hero:
 * the moment the first log hits the ground.
 */
export const GROWTH_START = LOG_DROP.firstImpact

/**
 * When the roots start to grow, in milliseconds from the mount of the hero:
 * the second log is almost at rest. A root that grows while a log still
 * bounces gets no attention.
 */
export const ROOTS_START = GROWTH_START + 1100

/** The gap between two entrance slots of a page heading, in milliseconds. */
export const STAGGER_INTERVAL = 70

/**
 * The in-view trigger of every block below the hero, in one place so the cards
 * and the footer enter alike.
 *
 * `amount` waits for a sixth of the block rather than firing on its first
 * pixel — a card that starts the moment its top edge appears has finished
 * before the visitor can read it. `transition` is the page's own entrance
 * curve, so a block that scrolls into view and a hero block that cascades on
 * load move the same way. `once` stays at its default: an entrance that
 * replays on every scroll past reads as flicker.
 */
export const IN_VIEW = { amount: 1 / 6, transition: 'entrance' } as const

/**
 * Marks an element that the static export bakes at a pre-animation value, for
 * the case the library cannot see.
 *
 * From inertia 0.0.12 a `Motion.*` writes this attribute itself whenever it
 * carries an `initial`, so an element with an `initial` needs nothing. An
 * element hidden by an **animated style** instead — the cards and the footer,
 * which start at `opacity: 0` because their `useInView` value starts at `0` —
 * has no `initial`, so the library has no signal to mark it. Put this on
 * those, with the `dataSet` prop.
 *
 * `entranceGuardCss()` in `app/+html.tsx` reveals every marked element when the
 * bundle never runs, whichever side wrote the attribute. The key is derived
 * from the library's own constant, so the two cannot drift apart.
 */
export const ENTRANCE_MARKER: Record<string, string> = {
  [ENTRANCE_ATTRIBUTE.replace(/^data-/, '')]: 'true',
}

/** Narrows `transition="…"` to the names above, and makes a typo an error. */
declare module '@rootnative/inertia' {
  interface RegisteredTransitions {
    entrance: TransitionConfig
    drop: TransitionConfig
    grow: TransitionConfig
    root: TransitionConfig
    pop: TransitionConfig
    hover: TransitionConfig
    orbit: TransitionConfig
    fall: TransitionConfig
    fireworks: TransitionConfig
    crawl: TransitionConfig
    sway: TransitionConfig
    flow: TransitionConfig
  }
}
