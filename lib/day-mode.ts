import type { ThemeMode } from '@rootnative/core'
import { useSyncExternalStore } from 'react'

import { daylight, MODE_CHOICE_KEY, type Season } from './daylight'
import { startThemeFade } from './theme-fade'

type Scheme = 'light' | 'dark'

/** How often the page looks at the clock again, for a tab that stays open past sunset. */
const CLOCK_INTERVAL = 60_000

const listeners = new Set<() => void>()
let timer: ReturnType<typeof setInterval> | undefined
/** `undefined` until the first read of the storage. */
let choice: Scheme | null | undefined

function emit() {
  listeners.forEach((listener) => listener())
}

/** The theme at the last look at the clock, to see a sunrise or a sunset in a tab that stays open. */
let lastMode: Scheme | undefined

let midnightTimer: ReturnType<typeof setTimeout> | undefined
/** This tab was open when the new year started. */
let sawMidnight = false
/** The time of the last look at the clock. */
let lastLook: number | undefined

/**
 * Sees the start of the new year between two looks at the clock. A computer
 * that sleeps near midnight can run the timer late, so a look up to a minute
 * after midnight counts too, and a later one doesn't.
 */
function lookForMidnight() {
  const now = new Date()
  const newYear = new Date(now.getFullYear(), 0, 1).getTime()
  const late = now.getTime() - newYear
  if (lastLook !== undefined && lastLook < newYear && late < CLOCK_INTERVAL) {
    sawMidnight = true
  }
  lastLook = now.getTime()
}

/** Sets a timer for the start of the new year when it is less than two looks at the clock away: the look itself can be a minute late. */
function waitForMidnight() {
  const now = new Date()
  const newYear = new Date(now.getFullYear() + 1, 0, 1).getTime()
  const wait = newYear - now.getTime()
  if (midnightTimer !== undefined || wait > CLOCK_INTERVAL * 2) {
    return
  }
  midnightTimer = setTimeout(() => {
    midnightTimer = undefined
    lookAtClock()
  }, wait + 20)
}

function lookAtClock() {
  lookForMidnight()
  waitForMidnight()
  const mode = clientMode()
  if (lastMode !== undefined && mode !== lastMode) {
    startThemeFade()
  }
  lastMode = mode
  emit()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  lastMode ??= clientMode()
  timer ??= setInterval(lookAtClock, CLOCK_INTERVAL)
  lastLook ??= Date.now()
  waitForMidnight()
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0) {
      clearInterval(timer)
      timer = undefined
      clearTimeout(midnightTimer)
      midnightTimer = undefined
    }
  }
}

function timeZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone ?? ''
  } catch {
    return ''
  }
}

/** The native apps and a browser that blocks the storage have no choice to read. */
function storedChoice(): Scheme | null {
  if (choice === undefined) {
    try {
      const stored = sessionStorage.getItem(MODE_CHOICE_KEY)
      choice = stored === 'dark' || stored === 'light' ? stored : null
    } catch {
      choice = null
    }
  }
  return choice
}

const clientMode = (): Scheme =>
  storedChoice() ?? (daylight(new Date(), timeZone()).night ? 'dark' : 'light')
const clientSeason = (): Season => daylight(new Date(), timeZone()).season

/** From December 1 to the end of December 25, on the clock of the visitor. */
const clientChristmas = (): boolean => {
  const now = new Date()
  return now.getMonth() === 11 && now.getDate() <= 25
}

/** The year that starts, from December 31 to the end of January 2, on the clock of the visitor. */
const clientNewYear = (): number | null => {
  const now = new Date()
  if (now.getMonth() === 11 && now.getDate() === 31) {
    return now.getFullYear() + 1
  }
  return now.getMonth() === 0 && now.getDate() <= 2 ? now.getFullYear() : null
}

// The export server has no clock of the visitor. It renders the light theme
// and the summer, which has no art of its own, and the client hydrates on the
// same two. React then renders again with the values of the client.
const serverMode = (): Scheme => 'light'
const serverSeason = (): Season => 'summer'
const serverChristmas = () => false
const serverNewYear = () => null
const clientMidnight = () => sawMidnight
const serverMidnight = () => false

/**
 * The theme of the page: the choice of the visitor, or else light by day and
 * dark by night on the clock of the visitor. Give it to `ThemeProvider` as
 * `mode`, with `chooseMode` as `onModeChange`.
 */
export function useDayMode(): Scheme {
  return useSyncExternalStore(subscribe, clientMode, serverMode)
}

/** The season of the visitor. See `daylight` for how the page finds it. */
export function useSeason(): Season {
  return useSyncExternalStore(subscribe, clientSeason, serverSeason)
}

/** True while the wordmark wears its Christmas cap. The export has no cap. */
export function useChristmas(): boolean {
  return useSyncExternalStore(subscribe, clientChristmas, serverChristmas)
}

/** The year that the page celebrates, or `null` on the other days. The export has none. */
export function useNewYear(): number | null {
  return useSyncExternalStore(subscribe, clientNewYear, serverNewYear)
}

/** Turns true at the moment the new year starts, and stays true until the page closes. A page that opens later has false. */
export function useNewYearMidnight(): boolean {
  return useSyncExternalStore(subscribe, clientMidnight, serverMidnight)
}

/**
 * Keeps the theme that the visitor picks with the toggle, for this visit: a
 * new visit follows the clock again. `dayGuardScript` reads the same key
 * before the first paint.
 */
export function chooseMode(mode: ThemeMode) {
  startThemeFade()
  choice = mode === 'system' ? null : mode
  try {
    if (choice) {
      sessionStorage.setItem(MODE_CHOICE_KEY, choice)
    } else {
      sessionStorage.removeItem(MODE_CHOICE_KEY)
    }
  } catch {
    // The choice still holds until the page closes.
  }
  lastMode = clientMode()
  emit()
}
