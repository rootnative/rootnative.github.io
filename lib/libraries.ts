import {
  MARK_DEVHUB,
  MARK_GAME_ENGINE,
  MARK_IMPULSE,
  MARK_INERTIA,
  MARK_UI,
  MARK_WEB,
} from './brand-marks'

export type LibraryStatus = 'in the lab' | 'experimental' | 'stable'

/** Which live preview a featured card shows in its media region. */
export type PreviewKind = 'motion' | 'components' | 'runtime'

/**
 * `core` is the three projects that Root Native works on first: `web`, `ui`
 * and `inertia`. `web` is the first entry of each list, and `game-engine` the last. The home page has one section for each group, and the core
 * section has the large cards.
 */
export type LibraryGroup = 'core' | 'more'

export interface Library {
  name: string
  group: LibraryGroup
  /** Material icon, used only when the library has no brand mark of its own. */
  icon: string
  /**
   * URL of the library's own brand mark, read from its repository at view time.
   * A mark carries its own brand colours, so a card that has one shows it on a
   * plain surface instead of inside the themed icon badge.
   */
  mark?: string
  /** What the project is for, in one or two words. The hero slider shows it as a label. */
  kind: string
  /** One short sentence for the hero slider. The card has the longer `description`. */
  tagline: string
  description: string
  /** The status of a library with no `npmPackage`. A published library takes its status from its npm version. */
  status: LibraryStatus
  /** npm package whose latest published version is shown on the card. */
  npmPackage?: string
  /**
   * The first command a user runs, shown on the card. Keep it short: the docs
   * have the peers and the full steps.
   */
  install?: string
  meta?: string
  githubUrl: string
  /** The docs site of the project. A project with no docs site has only its repository. */
  docsUrl?: string
  /**
   * A featured library takes a larger title. Only a featured library may carry
   * a `preview`. The core projects are the featured ones.
   */
  featured?: boolean
  /**
   * The live demo in the card's media region. Each preview runs the library
   * the card is about instead of describing it, so the card is the first
   * demo a visitor sees. See [components/card-preview.tsx](../components/card-preview.tsx).
   */
  preview?: PreviewKind
}

/**
 * Maps a published npm version to a release status. A version with a
 * prerelease tag (`0.0.0-alpha.3`) is experimental, and a version of three
 * bare numbers (`0.0.1`) is stable. `undefined` means unpublished.
 */
export function statusFromVersion(version: string | undefined): LibraryStatus {
  if (!version) {
    return 'in the lab'
  }
  return version.includes('-') ? 'experimental' : 'stable'
}

export const LIBRARIES: Library[] = [
  {
    name: 'web',
    kind: 'Web runtime',
    tagline: 'Your React Native app, as a real web app.',
    group: 'core',
    icon: 'web',
    mark: MARK_WEB,
    description:
      'A standalone web runtime for React Native. You write react-native, and it runs in the browser as a real web app.',
    status: 'stable',
    npmPackage: '@rootnative/web',
    install: 'npm install @rootnative/web-expo',
    meta: 'In place of react-native-web',
    githubUrl: 'https://github.com/rootnative/web',
    docsUrl: 'https://rootnative.org/web/',
    featured: true,
    preview: 'runtime',
  },
  {
    name: 'ui',
    kind: 'Interface',
    tagline: 'Material Design 3 components that take any design system.',
    group: 'core',
    icon: 'checkbox-multiple-blank-outline',
    mark: MARK_UI,
    description:
      'Material Design 3 components that take any design system. Swap the theme, keep the API.',
    status: 'stable',
    npmPackage: '@rootnative/components',
    install: 'npx rootnative create my-app',
    meta: 'Components, theme engine, icons and a CLI',
    githubUrl: 'https://github.com/rootnative/ui',
    docsUrl: 'https://rootnative.org/ui/',
    featured: true,
    preview: 'components',
  },
  {
    name: 'inertia',
    kind: 'Motion',
    tagline: 'Animations as props, with no worklets to write.',
    group: 'core',
    icon: 'animation-outline',
    mark: MARK_INERTIA,
    description:
      'Animations as props. No shared values, no worklets, no useAnimatedStyle to write.',
    status: 'stable',
    npmPackage: '@rootnative/inertia',
    install: 'npx expo install @rootnative/inertia',
    meta: 'Built on react-native-reanimated',
    githubUrl: 'https://github.com/rootnative/inertia',
    docsUrl: 'https://rootnative.org/inertia/',
    featured: true,
    preview: 'motion',
  },
  {
    name: 'impulse',
    kind: 'Gestures',
    tagline: 'A tap, a drag or a long press, written as an intent.',
    group: 'more',
    icon: 'gesture-tap',
    mark: MARK_IMPULSE,
    description:
      'Gestures as intents. You write a tap, a drag or a long press, not a builder chain.',
    status: 'experimental',
    npmPackage: '@rootnative/impulse',
    install: 'npx expo install @rootnative/impulse',
    meta: 'Built on react-native-gesture-handler',
    githubUrl: 'https://github.com/rootnative/impulse',
    docsUrl: 'https://rootnative.org/impulse/',
  },
  {
    name: 'devhub',
    kind: 'Dev builds',
    tagline: 'Keep every Expo dev build, and launch the right one.',
    group: 'more',
    icon: 'cellphone-link',
    mark: MARK_DEVHUB,
    description:
      'Keep every Expo dev build on your machine. Find the one that matches your code, and launch it.',
    status: 'experimental',
    npmPackage: '@rootnative/devhub',
    install: 'npm install --global @rootnative/devhub',
    meta: 'A CLI and a local page',
    githubUrl: 'https://github.com/rootnative/devhub',
    docsUrl: 'https://rootnative.org/devhub/',
  },
  {
    name: 'loupe',
    kind: 'Layout checks',
    tagline: 'Exact layout numbers for your AI agent.',
    group: 'more',
    icon: 'magnify-scan',
    description:
      'Layout checks for iOS and Android, built for AI agents. Your agent gets exact numbers, not a guess from a screenshot.',
    status: 'experimental',
    npmPackage: '@rootnative/loupe',
    install: 'npx -y @rootnative/loupe mcp',
    meta: 'A CLI, an MCP server and a skill for your agent',
    githubUrl: 'https://github.com/rootnative/loupe',
  },
  {
    name: 'game-engine',
    kind: 'Games',
    tagline: 'A 2D and 3D engine that runs inside Expo Go.',
    group: 'more',
    icon: 'gamepad-variant-outline',
    mark: MARK_GAME_ENGINE,
    description: 'A 2D and 3D engine that runs inside Expo Go. No custom native build, no eject.',
    status: 'experimental',
    npmPackage: '@rootnative/game-engine',
    install: 'npx expo install @rootnative/game-engine',
    meta: 'An ECS core, a Skia renderer and a three.js renderer',
    githubUrl: 'https://github.com/rootnative/game-engine',
  },
]

export interface LibraryGroupInfo {
  group: LibraryGroup
  title: string
  description: string
}

/** The sections of the home page, in order. */
export const GROUPS: LibraryGroupInfo[] = [
  {
    group: 'core',
    title: 'The core',
    description:
      'A web runtime, components and animation. Each one works alone, and they work best together.',
  },
  {
    group: 'more',
    title: 'More from Root Native',
    description: 'Gestures, tools for your builds and your layout checks, and games.',
  },
]

export const LINKS = {
  org: 'https://github.com/rootnative',
  uiDocs: 'https://rootnative.org/ui/',
  examples: 'https://github.com/raajnadar/waypoint',
  repositories: 'https://github.com/orgs/rootnative/repositories',
}
