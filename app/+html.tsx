import { schemeGuardCss, schemeGuardScript } from '@rootnative/core/static-export'
import { entranceGuardCss, entranceGuardNoscriptCss } from '@rootnative/inertia/static-export'
import { shellTags } from '@rootnative/seo/expo-router'
import { ScrollViewStyleReset, useServerDocumentContext } from 'expo-router/html'
import type { PropsWithChildren } from 'react'

import { STRIPE_PROPERTY_CSS } from '../lib/accent'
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
 * The hosts the first paint reads from: the org avatar in the hero and the
 * library marks on the cards (`lib/brand-marks.ts`), and the version pills
 * (`lib/use-npm-version.ts`). The pills use `fetch`, which is a CORS request,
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
        {/* Registers the stripe colour of a filled button as a colour, so its hover fades. */}
        <style dangerouslySetInnerHTML={{ __html: STRIPE_PROPERTY_CSS }} />
        <script dangerouslySetInnerHTML={{ __html: schemeGuard.script }} />
        <style dangerouslySetInnerHTML={{ __html: schemeGuard.css }} />
        <style dangerouslySetInnerHTML={{ __html: entranceGuardCss() }} />
        <noscript>
          <style dangerouslySetInnerHTML={{ __html: entranceGuardNoscriptCss }} />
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
