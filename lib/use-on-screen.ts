import { useInView, useValueChange } from '@rootnative/inertia'
import { useState, type RefObject } from 'react'

/** Both ways, and with no curve: the value is a switch, not a motion. */
const SWITCH = { once: false, transition: { type: 'no-animation' } } as const

/**
 * `true` while a part of the element of `ref` is in the viewport. For a loop
 * that has no end: it runs only while a visitor can see it. As `useInView`,
 * it needs a `Motion.ScrollView` around the page.
 */
export function useOnScreen(ref: RefObject<unknown>): boolean {
  const inView = useInView(ref, SWITCH)
  const [onScreen, setOnScreen] = useState(false)
  useValueChange(inView, (value) => setOnScreen(value > 0.5))
  return onScreen
}
