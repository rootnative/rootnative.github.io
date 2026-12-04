import { createMaterialTheme } from '@rootnative/core/create-theme'

/** The colours of the raised elements, in one scheme. See `useAccent` in `lib/accent.ts`. */
export type Accent = {
  /** Text and thin lines: links, rules, the eyebrow, and the highlighted word of the title. */
  text: string
  /**
   * The face of a main button, its stripes, and its label. The face and the
   * stripes are a dark and a light grey, and the label keeps a contrast of at
   * least 4.5:1 on each.
   */
  accent: string
  accentStripe: string
  onAccent: string
  /**
   * The face and the stripes of a main button under the pointer, one step
   * darker. The library still blends its 8 % hover layer over the face, so
   * these keep the step between the face and the stripes after that blend.
   */
  accentHover: string
  accentStripeHover: string
  /** The side faces of each raised element: the buttons, the cards, the hero panel and its tiles. */
  accentSide: string
  /** The face of the hero panel, its text, and the darker parts in it. */
  panel: string
  onPanel: string
  panelShade: string
  /** The face of a quiet button and its label. */
  soft: string
  onSoft: string
  /** The border of a quiet or outlined button. */
  line: string
}

// Black and white only, so the library marks carry the colour of the page.
// The values are hand-picked: no Material role is a true black.
// `scripts/build-cards.mjs` copies the dark values.
const INK = '#1a1a1a'
const PAPER = '#f2f2f2'

export const ACCENTS: { light: Accent; dark: Accent } = {
  light: {
    text: INK,
    accent: '#262626',
    accentStripe: '#5a5a5a',
    onAccent: '#ffffff',
    accentHover: '#000000',
    accentStripeHover: '#333333',
    // A black side on the near-black face has no edge. The right face keeps
    // this light grey, and `SHADE` in `lib/depth.ts` darkens the cut face
    // and the bottom face, so each face stands out from the face and the page.
    accentSide: '#a8a8a8',
    panel: '#262626',
    onPanel: '#ffffff',
    panelShade: '#000000',
    soft: '#e0e0e0',
    onSoft: INK,
    line: INK,
  },
  dark: {
    text: PAPER,
    accent: PAPER,
    accentStripe: '#aaaaaa',
    onAccent: INK,
    accentHover: '#b8b8b8',
    accentStripeHover: '#858585',
    accentSide: '#bdbdbd',
    panel: '#2a2a2a',
    onPanel: PAPER,
    panelShade: '#000000',
    soft: '#333333',
    onSoft: PAPER,
    line: PAPER,
  },
}

// The seed only sets the secondary and tertiary roles: the status pills and
// the card previews. The primary roles come from `ACCENTS`.
const SEED = '#ffb300'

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
  inversePrimary: accent.accentSide,
})

// In each scheme a card is one step lighter than the page, so the cards and
// the buttons are the light blocks of the page. The theme gives the page and
// a card the same colour. The light scheme moves the page down, and the dark
// scheme moves the cards up. `scripts/build-cards.mjs` copies the dark rule.
export const lightTheme = {
  ...neutral.lightTheme,
  colors: {
    ...neutral.lightTheme.colors,
    ...primaryRoles(ACCENTS.light),
    background: neutral.lightTheme.colors.surfaceContainer,
  },
}

export const darkTheme = {
  ...neutral.darkTheme,
  colors: {
    ...neutral.darkTheme.colors,
    ...primaryRoles(ACCENTS.dark),
    surface: neutral.darkTheme.colors.surfaceContainer,
  },
}
