import { useThemeMode } from '@rootnative/core'

import { ACCENTS, GROUND, type Accent, type Ground } from './theme'

/** The colours of the buttons, the links and the rules in the current scheme, from `lib/theme.ts`. */
export function useAccent(): Accent {
  const { scheme } = useThemeMode()
  return scheme === 'dark' ? ACCENTS.dark : ACCENTS.light
}

/** The colours of the ground on the home page in the current scheme: the page, the soil and the roots. */
export function useGround(): Ground {
  const { scheme } = useThemeMode()
  return scheme === 'dark' ? GROUND.dark : GROUND.light
}
