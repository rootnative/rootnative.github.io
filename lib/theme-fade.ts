import { THEME_FADE } from './motion'

const ATTRIBUTE = 'data-theme-fade'

/** The colour properties that a change of the theme changes, on an element and in the art. */
const PROPERTIES = ['color', 'background-color', 'border-color', 'fill', 'stroke', 'stop-color']

let timer: ReturnType<typeof setTimeout> | undefined

/**
 * Makes the next change of the theme a fade, on the web. Call it before the
 * theme changes.
 *
 * A change of the theme gives each coloured element of the page a new colour
 * in one render, so no component can animate it. This marks `<html>` for the
 * time of the fade, and `themeFadeCss` gives each element a CSS transition on
 * its colours in that time. After the fade the mark is gone, so a hover or an
 * animation of the page never gets this transition.
 *
 * The native apps have no document: there the theme changes at once.
 */
export function startThemeFade() {
  if (typeof document === 'undefined') {
    return
  }
  document.documentElement.setAttribute(ATTRIBUTE, '')
  clearTimeout(timer)
  // A little longer than the fade, so the last frame is not cut.
  timer = setTimeout(
    () => document.documentElement.removeAttribute(ATTRIBUTE),
    THEME_FADE.duration + 100,
  )
}

/**
 * The CSS for the HTML shell. A visitor who asked for less motion gets the
 * change at once, as the rest of the site does with `reducedMotion="user"`.
 *
 * Don't give a scroll container a background colour of the theme. Chromium
 * runs a fade of `background-color` on the compositor, and a container that
 * scrolls can keep the colour of one frame after the fade ends: the page
 * stayed light in the dark theme. Put the colour on a view around it.
 */
export function themeFadeCss(): string {
  const transition = PROPERTIES.map(
    (property) => `${property} ${THEME_FADE.duration}ms ${THEME_FADE.curve}`,
  ).join(', ')
  // `:where` gives the rule no weight: an element that has a transition of
  // its own keeps it, and only loses the fade.
  return `@media (prefers-reduced-motion: no-preference) {
  :where(html[${ATTRIBUTE}], html[${ATTRIBUTE}] *) {
    transition: ${transition};
  }
}
`
}
