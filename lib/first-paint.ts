import { SCHEME_ATTRIBUTE, THEME_READY_ATTRIBUTE } from '@rootnative/core/static-export'

/**
 * The colour roles of the text that a night visitor sees before the script
 * runs: the ink of the hero title, the default text, the quiet text, and the
 * green of the highlighted words.
 */
export type FirstPaintRole = 'ink' | 'text' | 'muted' | 'accent'

const ATTRIBUTE = 'data-paint'

/**
 * Marks a text that shows from the first paint in each theme. Spread the
 * result on the element that holds the text and its colour:
 * `<Text {...firstPaint('ink')}>`. It is a spread because the types of `Text`
 * and `Typography` have no `dataSet`, which the web runtime reads on each
 * element.
 *
 * The export bakes the light theme into the HTML, and `schemeGuardCss` hides
 * the page from a visitor who gets the dark theme until the script shows that
 * theme. With a slow script that visitor looks at an empty page for seconds,
 * and the largest text of the page counts as painted only then. A marked text
 * stays visible in that time, in the colour of its role in the dark theme.
 *
 * Mark only text with no background of its own: the title, the first
 * paragraph. A button or a card needs the colours of its box too.
 */
export function firstPaint(role: FirstPaintRole): { dataSet: Record<string, string> } {
  return { dataSet: { [ATTRIBUTE.replace(/^data-/, '')]: role } }
}

/**
 * The CSS for the HTML shell, after `schemeGuardCss`. `colours` are those of
 * the dark theme. `timeoutMs` is the timeout of `schemeGuardCss`: when the
 * script never runs, the guard shows the light page after that time, and the
 * dark colours must end at the same moment.
 *
 * Each colour is an animation with one value from its start to its end. An
 * animation wins over the colour that the export wrote on the element, and it
 * gives the colour back when it ends.
 */
export function firstPaintCss(colours: Record<FirstPaintRole, string>, timeoutMs = 8000): string {
  const guarded = `html[${SCHEME_ATTRIBUTE}='dark']:not([${THEME_READY_ATTRIBUTE}])`
  const roles = Object.entries(colours)
    .map(
      ([role, colour]) => `@keyframes first-paint-${role} {
  from, to { color: ${colour}; }
}
${guarded} [${ATTRIBUTE}='${role}'] {
  animation: first-paint-${role} ${timeoutMs}ms;
}
`,
    )
    .join('')
  return `${guarded} [${ATTRIBUTE}] {
  visibility: visible;
}
${roles}`
}
