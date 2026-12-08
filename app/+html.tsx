import { schemeGuardCss, schemeGuardScript } from '@rootnative/core/static-export'
import {
  entranceGuardCss,
  entranceGuardNoscriptCss,
  READY_ATTRIBUTE,
} from '@rootnative/inertia/static-export'
import { shellTags } from '@rootnative/seo/expo-router'
import { ScrollViewStyleReset, useServerDocumentContext } from 'expo-router/html'
import type { PropsWithChildren } from 'react'

import { ROOTS_ATTRIBUTE } from '../lib/motion'
import { darkTheme, lightTheme } from '../lib/theme'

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
 * The guard reads the mode that the theme toggle stored, then the OS scheme.
 * `app/_layout.tsx` gives `ThemeProvider` the storage, and both use the
 * default key.
 */
const schemeGuard = {
  script: schemeGuardScript(),
  css: schemeGuardCss({ background: DARK_BACKGROUND }),
}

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
        })}
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <ScrollViewStyleReset />
        <style dangerouslySetInnerHTML={{ __html: rootCss }} />
        <script dangerouslySetInnerHTML={{ __html: schemeGuard.script }} />
        <style dangerouslySetInnerHTML={{ __html: schemeGuard.css }} />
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
