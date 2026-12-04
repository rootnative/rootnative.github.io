import { IconButton } from '@rootnative/components'
import { useThemeMode } from '@rootnative/core'
import { useMemo } from 'react'

import { useAccent } from '../lib/accent'
import { chisel, chiselOutline, CUT } from '../lib/chisel'
import { Raised, usePressed } from './raised'

const SHAPE = chisel(CUT.button)

/**
 * Changes between the light and the dark theme. The first press leaves the
 * system setting, and `ThemeProvider` stores the choice.
 *
 * It has the colours of a tonal `Button` of the site, so it pairs with the
 * GitHub button beside it.
 */
export function ThemeToggle() {
  const { soft, onSoft, line, accentSide } = useAccent()
  const { scheme, setMode } = useThemeMode()
  const dark = scheme === 'dark'
  const { pressed, handlers } = usePressed()
  const shape = useMemo(
    () => [SHAPE, chiselOutline(CUT.button, line, 1), { borderColor: line }],
    [line],
  )

  return (
    <Raised color={accentSide} pressed={pressed}>
      <IconButton
        variant="outlined"
        shape="square"
        containerColor={soft}
        contentColor={onSoft}
        icon={dark ? 'white-balance-sunny' : 'weather-night'}
        accessibilityLabel={dark ? 'Use the light theme' : 'Use the dark theme'}
        onPress={() => setMode(dark ? 'light' : 'dark')}
        {...handlers}
        style={shape}
      />
    </Raised>
  )
}
