import { SCHEME_ATTRIBUTE, schemeGuardCss } from '@rootnative/core/static-export'
import {
  entranceGuardCss,
  entranceGuardNoscriptCss,
  READY_ATTRIBUTE,
} from '@rootnative/inertia/static-export'
import { shellTags } from '@rootnative/seo/expo-router'
import { ScrollViewStyleReset, useServerDocumentContext } from 'expo-router/html'
import type { PropsWithChildren } from 'react'

import { heroPrepaintCss } from '../components/home-hero'
import { dayGuardScript } from '../lib/daylight'
import { firstPaintCss } from '../lib/first-paint'
import { ROOTS_ATTRIBUTE } from '../lib/motion'
import { themeFadeCss } from '../lib/theme-fade'
import { ACCENTS, darkTheme, lightTheme } from '../lib/theme'

const LIGHT_BACKGROUND = lightTheme.colors.background
const DARK_BACKGROUND = darkTheme.colors.background

/**
 * The CSS paints before any JS runs, so the export writes the colour into it. The
 * dark first paint is the job of `schemeGuardCss` below: the export bakes the
 * light theme into the HTML, and the guard hides it from a dark-scheme reader
 * until `ThemeProvider` shows the final theme.
 */
const rootCss = `
:root {
  color-scheme: light dark;
  background-color: ${LIGHT_BACKGROUND};
}
`

/**
 * The guard reads the theme that the visitor picked with the toggle, then the
 * clock of the visitor: night gets the dark theme. `lib/day-mode.ts` makes the
 * same decision for `ThemeProvider` after hydration, from the same function.
 */
const schemeGuard = {
  script: dayGuardScript(SCHEME_ATTRIBUTE, { light: LIGHT_BACKGROUND, dark: DARK_BACKGROUND }),
  css: schemeGuardCss({ background: DARK_BACKGROUND }),
}

/**
 * The guard hides the page from a night visitor until the script runs. The
 * title and the first paragraph of each page stay visible in that time, in
 * the colours of the dark theme: see `firstPaint` in `lib/first-paint.ts`.
 */
const firstPaint = firstPaintCss({
  ink: darkTheme.colors.onBackground,
  text: darkTheme.colors.onSurface,
  muted: darkTheme.colors.onSurfaceVariant,
  accent: ACCENTS.dark.text,
})

/**
 * The static HTML has the compact layout of each part. The `unstable_minWidth`
 * styles give a wide screen its own layout from the first paint, and this CSS
 * does it for the two parts of the hero that a style can't reach.
 */
const prepaint = heroPrepaintCss()

/**
 * GitHub Pages has `/showcase` and gives the 404 page for `/showcase/`: it
 * has no redirect of its own. This sends a visitor from an address that ends
 * with a slash to the same address with no slash, before the 404 page paints.
 * An address with no page gets the 404 page one time more and stays there. A
 * crawler still gets the 404 status for the address with the slash.
 *
 * It ends with a semicolon, because the guard script comes after it in the
 * same tag. With none, the browser reads the two as one call and the guard
 * never runs.
 */
const slashRedirect = `(function () {
  var path = window.location.pathname
  if (path.length > 1 && path.charAt(path.length - 1) === '/') {
    window.location.replace(path.replace(/\\/+$/, '') + window.location.search + window.location.hash)
  }
})();
`

/**
 * A root of the network starts hidden by its stroke offset, and inertia's
 * entrance guard puts back only the opacity and the transform. This is the
 * same guard for the stroke: the roots show after 4s when the bundle never
 * runs, and at once with no JavaScript.
 */
const rootsGuard = {
  css: `@keyframes roots-guard {
  to { stroke-dashoffset: 0; }
}
html:not([${READY_ATTRIBUTE}]) [${ROOTS_ATTRIBUTE}] path {
  animation: roots-guard 0s 4000ms forwards;
}
`,
  noscriptCss: `[${ROOTS_ATTRIBUTE}] path {
  stroke-dashoffset: 0 !important;
}
`,
}

/**
 * The hosts the first paint reads from: the org avatar in the header and the
 * library marks in the soil and on the cards (`lib/brand-marks.ts`), and the
 * versions on the cards (`lib/use-npm-version.ts`). The pills use `fetch`, which is a CORS request,
 * so that connection needs `crossOrigin`.
 */
const PRECONNECT = [
  { href: 'https://avatars.githubusercontent.com' },
  { href: 'https://raw.githubusercontent.com' },
  { href: 'https://registry.npmjs.org', crossOrigin: true },
]

export default function Root({ children }: PropsWithChildren) {
  const { htmlAttributes, headNodes, bodyAttributes, bodyNodes } = useServerDocumentContext()
  return (
    <html lang="en" {...htmlAttributes}>
      <head>
        {shellTags({
          preconnect: PRECONNECT,
          themeColor: { light: LIGHT_BACKGROUND, dark: DARK_BACKGROUND },
          appleTouchIcon: '/apple-touch-icon.png',
          manifest: '/manifest.webmanifest',
        })}
        {/* Google shows a favicon of 48 px or a multiple of it. The `favicon.ico`
            of the Expo export has 16 and 32 px. */}
        <link rel="icon" type="image/png" sizes="192x192" href="/icon-192.png" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <ScrollViewStyleReset />
        <style dangerouslySetInnerHTML={{ __html: rootCss }} />
        <script dangerouslySetInnerHTML={{ __html: slashRedirect + schemeGuard.script }} />
        <style dangerouslySetInnerHTML={{ __html: schemeGuard.css + firstPaint }} />
        <style dangerouslySetInnerHTML={{ __html: prepaint }} />
        <style dangerouslySetInnerHTML={{ __html: themeFadeCss() }} />
        <style dangerouslySetInnerHTML={{ __html: entranceGuardCss() + rootsGuard.css }} />
        <noscript>
          <style
            dangerouslySetInnerHTML={{ __html: entranceGuardNoscriptCss + rootsGuard.noscriptCss }}
          />
        </noscript>
        {/* From Expo SDK 58 the server renderer gives the page metadata, the CSS and the
            JavaScript bundles to this shell. Without these nodes the page has no head tags
            and does not hydrate. They come after `shellTags`, so the charset stays in the
            first 1024 bytes. */}
        {headNodes}
      </head>
      <body {...bodyAttributes}>
        {children}
        {bodyNodes}
      </body>
    </html>
  )
}
