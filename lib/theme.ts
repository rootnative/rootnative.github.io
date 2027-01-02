import { createMaterialTheme } from '@rootnative/material3/create-theme'

/** The colours of the buttons, the links and the rules, in one scheme. See `useAccent` in `lib/accent.ts`. */
export type Accent = {
  /** Text and thin lines: links, rules, the eyebrow, and the highlighted words of the title. */
  text: string
  /** The face of a filled button and its label: ink and paper, at more than 4.5:1. */
  accent: string
  onAccent: string
  /** The face of a filled button under the pointer. The library blends its 8 % hover layer over it. */
  accentHover: string
  /** The face of a tonal button and its label, and the hover fill of an outlined one. */
  soft: string
  onSoft: string
  /** The border and the label of an outlined button. */
  line: string
}

// The colours of the org logo: its near-black, its white, and its leaf green,
// which runs from #507830 at the stem to #b0d058 at the tip. The values are
// hand-picked: no Material role is a true black. `scripts/build-cards.mjs`
// has the same green for the README art.
//
// A button is flat: ink with a paper label on the light page, and paper with an
// ink label on the dark one. The green is for text: links, rules and the
// highlighted words. On the blue sky of the light page, the text green is one
// step darker (`textOnSky`) to keep 4.5:1.
const INK = '#1e1a15'
const PAPER = '#f4f0e6'
const SKY = '#c8e0f2'

const LEAF = {
  tip: '#a6cc52',
  mid: '#7fa940',
  deep: '#6f9a3a',
  text: '#476e29',
  textOnSky: '#426826',
}

export const ACCENTS: { light: Accent; dark: Accent } = {
  light: {
    text: LEAF.textOnSky,
    accent: INK,
    onAccent: PAPER,
    accentHover: '#000000',
    soft: '#e4f0f9',
    onSoft: INK,
    line: INK,
  },
  dark: {
    text: LEAF.tip,
    accent: PAPER,
    onAccent: INK,
    accentHover: '#ffffff',
    soft: '#2b251d',
    onSoft: PAPER,
    line: PAPER,
  },
}

/**
 * The colours of the ground on the home page. Above the ground is the page and
 * the wordmark; they follow the scheme. Below it are the soil, the roots and
 * the layers; they are the same in both schemes, because soil is dark.
 */
export type Ground = {
  /** The page above the ground, and the wordmark on it. */
  page: string
  wordmark: string
  /** The dust that a log kicks up from the ground, in front of the page. */
  dust: string
  /** The sun and its glow, the moon and the stars behind the wordmark. Each scheme can show each of them: one body sets as the other rises. */
  sky: { sun: string; glow: string; moon: string; star: string }
  /** The animals in the soil: an earthworm and its band, an ant, a grub and its head, a beetle and its head. */
  life: {
    worm: string
    wormBand: string
    ant: string
    grub: string
    grubHead: string
    beetle: string
    beetleHead: string
  }
  /** What falls from the sky in a season. Each scheme has its own value, because each page has its own colour. */
  snow: string
  petal: string
  /** The fireworks and the digits of the new year, in front of the page. */
  fireworks: readonly [string, string, string]
  year: string
  /** The art of the seasons on the ground: the snow, the leaves of autumn, the two ends of the sapling in autumn, and a flower with its middle. */
  season: {
    snowCover: string
    leaves: readonly [string, string, string]
    autumnLeaf: readonly [string, string]
    flowers: readonly [string, string]
    flowerMiddle: string
    /** The Christmas cap on the R: the felt, its fold, the fur, and the edge that shows the fur on a white letter. */
    cap: { felt: string; fold: string; fur: string; furEdge: string }
  }
  /** The soil of the hero, from the grass down. */
  soil: string
  soilDeep: string
  pebbles: readonly [string, string, string, string]
  /** The end of a log, for the two o's of the wordmark: bark, the light outer wood, the heartwood, its rings, the pith and a crack. */
  wood: {
    bark: string
    barkLine: string
    sapwood: string
    heart: string
    heartEdge: string
    ring: string
    pith: string
  }
  /** The three blades of the grass, and the two ends of the leaf: the stem and the tip. */
  grass: readonly [string, string, string]
  leaf: readonly [string, string]
  /** A root, the ring of a project node, and the face of a node. */
  root: string
  ring: string
  node: string
  /** Text on the soil. Each pair keeps 4.5:1 or more on the soil and on each layer. */
  onSoil: string
  onSoilMuted: string
  link: string
  /** A card on a layer, its border, and the block of its install command. */
  card: string
  cardLine: string
  code: string
  /** The layers below the hero, from the top down, and the bedrock at the end. */
  layers: readonly { color: string; muted: string }[]
  bedrock: string
  onBedrock: string
}

const SOIL = {
  sky: { sun: '#e9b23c', glow: '#fff4cc', moon: '#e8dcc6', star: '#e8dcc6' },
  life: {
    worm: '#cf9484',
    wormBand: '#e8b8a8',
    ant: '#c45a2c',
    grub: '#eadcb8',
    grubHead: '#b4622f',
    beetle: '#a6a34c',
    beetleHead: '#6f6d2c',
  },
  season: {
    snowCover: '#f7f9fa',
    leaves: ['#c8642a', '#e09a2f', '#9a4a22'],
    autumnLeaf: ['#b4501f', '#eaa63a'],
    flowers: ['#f7f9fa', '#f2a7c0'],
    flowerMiddle: '#e9b23c',
    cap: { felt: '#c8312b', fold: '#96201d', fur: '#f7f9fa', furEdge: '#c3ccd1' },
  },
  soil: '#3b2b1f',
  soilDeep: '#30241a',
  pebbles: ['#5a4636', '#4a3a2c', '#6b5442', '#3f3125'],
  wood: {
    bark: '#4a3322',
    barkLine: '#2b1d12',
    sapwood: '#e6c690',
    heart: '#d9ad72',
    heartEdge: '#c39158',
    ring: '#a5763f',
    pith: '#6e4a2c',
  },
  grass: [LEAF.deep, '#8bb546', '#5f8a32'],
  leaf: ['#507830', '#b0d058'],
  root: '#e8dcc6',
  ring: '#8bb546',
  node: '#17110c',
  onSoil: '#f4f0e6',
  onSoilMuted: '#b6a58c',
  link: LEAF.tip,
  card: 'rgba(15, 11, 8, 0.35)',
  cardLine: 'rgba(232, 220, 198, 0.16)',
  code: 'rgba(15, 11, 8, 0.55)',
  layers: [
    { color: '#5a4330', muted: '#d6c2a6' },
    { color: '#45331f', muted: '#c9b393' },
    { color: '#2e2218', muted: '#b8a385' },
  ],
  bedrock: '#0f0b08',
  onBedrock: '#b6a58c',
} as const

export const GROUND: { light: Ground; dark: Ground } = {
  light: {
    ...SOIL,
    page: SKY,
    wordmark: '#1e1a15',
    dust: SOIL.pebbles[2],
    snow: '#f7f9fa',
    petal: '#e58aa8',
    fireworks: ['#c8312b', '#b87a12', '#507830'],
    year: '#b3261e',
  },
  dark: {
    ...SOIL,
    page: '#14110d',
    wordmark: '#f4f0e6',
    dust: SOIL.onSoilMuted,
    snow: '#f7f9fa',
    petal: '#f2a7c0',
    fireworks: ['#ff7a6b', '#ffd166', '#b0d058'],
    year: '#ffd166',
  },
}

// The seed only sets the secondary and tertiary roles: the status pills and
// the card previews. The primary roles come from `ACCENTS`.
const SEED = LEAF.mid

// `roundness: 0` makes each corner square. The buttons and the cards then take
// the chisel cut of `lib/chisel.ts`, which needs a square corner to cut.
//
// `surfaceTone: 'neutral'` gives grey surfaces with no tint, so the accent of
// the buttons and of the hero panel is the one colour of the page.
const neutral = createMaterialTheme(SEED, {
  variant: 'vibrant',
  roundness: 0,
  surfaceTone: 'neutral',
})

const primaryRoles = (accent: Accent) => ({
  primary: accent.text,
  onPrimary: accent.onAccent,
  primaryContainer: accent.soft,
  onPrimaryContainer: accent.onSoft,
})

// The page is the sky above the soil: day blue in the light scheme, night in
// the dark one. A card stays one step lighter than the page, so the dark scheme
// moves the cards up.
export const lightTheme = {
  ...neutral.lightTheme,
  colors: {
    ...neutral.lightTheme.colors,
    ...primaryRoles(ACCENTS.light),
    background: GROUND.light.page,
  },
}

export const darkTheme = {
  ...neutral.darkTheme,
  colors: {
    ...neutral.darkTheme.colors,
    ...primaryRoles(ACCENTS.dark),
    background: GROUND.dark.page,
    surface: neutral.darkTheme.colors.surfaceContainer,
  },
}
