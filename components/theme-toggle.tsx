import { IconButton } from '@rootnative/components'
import { useThemeMode } from '@rootnative/core'
import { StyleSheet } from 'react-native'

import { useAccent } from '../lib/accent'

/**
 * Changes between the light and the dark theme. The first press leaves the
 * system setting, and `ThemeProvider` stores the choice.
 *
 * It has the colours of a tonal `Button` of the site, so it pairs with the
 * GitHub button beside it.
 */
export function ThemeToggle() {
  const { soft, onSoft } = useAccent()
  const { scheme, setMode } = useThemeMode()
  const dark = scheme === 'dark'

  return (
    <IconButton
      variant="outlined"
      shape="square"
      containerColor={soft}
      contentColor={onSoft}
      icon={dark ? 'white-balance-sunny' : 'weather-night'}
      accessibilityLabel={dark ? 'Use the light theme' : 'Use the dark theme'}
      onPress={() => setMode(dark ? 'light' : 'dark')}
      style={[styles.border, { borderColor: soft }]}
    />
  )
}

const styles = StyleSheet.create({
  border: {
    borderWidth: 2,
  },
})
