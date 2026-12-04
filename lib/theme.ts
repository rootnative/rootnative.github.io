import { createMaterialTheme } from '@rootnative/core/create-theme'

// Seeded from the blue at the centre of the rootnative hero gradient.
const SEED = '#60A5FA'

// `roundness: 0` makes each corner square. The buttons and the cards then take
// the chisel cut of `lib/chisel.ts`, which needs a square corner to cut.
//
// `surfaceTone: 'neutral'` gives grey surfaces with no blue tint, so the blue
// of the buttons and of the hero panel is the one colour of the page.
const neutral = createMaterialTheme(SEED, {
  variant: 'vibrant',
  roundness: 0,
  surfaceTone: 'neutral',
})

// In each scheme a card is one step lighter than the page, so the cards and
// the buttons are the light blocks of the page. The theme gives the page and
// a card the same colour. The light scheme moves the page down, and the dark
// scheme moves the cards up. `scripts/build-cards.mjs` copies the dark rule.
export const lightTheme = {
  ...neutral.lightTheme,
  colors: {
    ...neutral.lightTheme.colors,
    background: neutral.lightTheme.colors.surfaceContainer,
  },
}

export const darkTheme = {
  ...neutral.darkTheme,
  colors: {
    ...neutral.darkTheme.colors,
    surface: neutral.darkTheme.colors.surfaceContainer,
  },
}
