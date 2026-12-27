import { useInView, useValueChange } from '@rootnative/inertia'
import { useEffect, useRef, useState, type RefObject } from 'react'

/** With no curve: the value is a switch, not a motion. */
const AT_ONCE = { type: 'no-animation' } as const
const SWITCH = { once: false, transition: AT_ONCE } as const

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

/**
 * When this share of the element of `ref` was in the viewport for the first
 * time, in milliseconds from the mount, or `null` before that. For a motion
 * that must wait for the visitor. It needs a `Motion.ScrollView` too.
 */
export function useFirstSeen(ref: RefObject<unknown>, amount: number): number | null {
  const inView = useInView(ref, { amount, transition: AT_ONCE })
  const mountedAt = useRef(0)
  const [seenAt, setSeenAt] = useState<number | null>(null)
  useEffect(() => {
    mountedAt.current = performance.now()
  }, [])
  const report = (value: number) => {
    if (value > 0.5) {
      setSeenAt((known) => known ?? performance.now() - mountedAt.current)
    }
  }
  useValueChange(inView, report)
  // `useValueChange` doesn't report the value it starts with, and an element
  // of the first screen can be in view before that start. `useInView` renders
  // this component again when it sees the element, so read the value then too.
  useEffect(() => report(inView.value))
  return seenAt
}
