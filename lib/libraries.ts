import {
  MARK_DEADWOOD,
  MARK_DEVHUB,
  MARK_GAME_ENGINE,
  MARK_IMPULSE,
  MARK_INERTIA,
  MARK_LOUPE,
  MARK_UI,
  MARK_WEB,
} from './brand-marks'

export type LibraryStatus = 'in the lab' | 'experimental' | 'stable'

/**
 * `core` is the interface of an app and how it behaves: `web`, `ui`, `inertia`
 * and `impulse`. `more` is the tools and the games. `web` is the first entry
 * of each list, and `game-engine` the last. The home page has one layer of
 * soil for each group, and the core projects are the main roots.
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
  /** What the project is for, in one or two words: the label of its node and its card. */
  kind: string
  /** One short sentence, for the hover card of its node. The card in the layers has the longer `description`. */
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
  },
  {
    name: 'ui',
    kind: 'Interface',
    tagline: 'Components in your design, Material Design 3 by default.',
    group: 'core',
    icon: 'checkbox-multiple-blank-outline',
    mark: MARK_UI,
    description:
      'Material Design 3 is the default look, not the only one. Change the theme, one component, or its source code.',
    status: 'stable',
    npmPackage: '@rootnative/components',
    install: 'npx rootnative create my-app',
    meta: 'Components, theme engine, icons and a CLI',
    githubUrl: 'https://github.com/rootnative/ui',
    docsUrl: 'https://rootnative.org/ui/',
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
  },
  {
    name: 'impulse',
    kind: 'Gestures',
    tagline: 'A tap, a drag or a long press, written as an intent.',
    group: 'core',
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
    mark: MARK_LOUPE,
    description:
      'Layout checks for iOS and Android, built for AI agents. Your agent gets exact numbers, not a guess from a screenshot.',
    status: 'experimental',
    npmPackage: '@rootnative/loupe',
    install: 'npx -y @rootnative/loupe mcp',
    meta: 'A CLI, an MCP server and a skill for your agent',
    githubUrl: 'https://github.com/rootnative/loupe',
  },
  {
    name: 'deadwood',
    kind: 'App size',
    tagline: 'Finds what your app ships but never uses.',
    group: 'more',
    icon: 'axe',
    mark: MARK_DEADWOOD,
    description:
      'Finds the code and assets that your React Native or Expo app ships but never uses, and tells you how to cut them.',
    status: 'experimental',
    npmPackage: '@rootnative/deadwood',
    install: 'npx @rootnative/deadwood check dist',
    meta: 'A CLI that reads your Expo export',
    githubUrl: 'https://github.com/rootnative/deadwood',
    docsUrl: 'https://rootnative.org/deadwood/',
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
      'A web runtime, components, animation and gestures: the interface and how it behaves. Take what you need: only ui needs another one, inertia, for its motion.',
  },
  {
    group: 'more',
    title: 'More from Root Native',
    description: 'Tools for your builds, your layout checks and your app size, and games.',
  },
]

export const LINKS = {
  org: 'https://github.com/rootnative',
  examples: 'https://github.com/raajnadar/waypoint',
  repositories: 'https://github.com/orgs/rootnative/repositories',
}

/**
 * The links of Root Native on social sites, in the order of the footer. The
 * README has the same list: change them together. An invite isn't a profile,
 * so `profile: false` keeps it out of the `sameAs` list of the JSON-LD.
 */
export const SOCIAL = [
  { name: 'Discord', url: 'https://discord.gg/T8VuYTk2Qs', profile: false },
  { name: 'Bluesky', url: 'https://bsky.app/profile/rootnative.org', profile: true },
  { name: 'X', url: 'https://x.com/rootnative_org', profile: true },
  { name: 'Instagram', url: 'https://www.instagram.com/rootnative_org/', profile: true },
] as const
