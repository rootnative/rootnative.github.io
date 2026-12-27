import 'react-native'
// The `unstable_minWidth` style key of `@rootnative/web`: rule 2 of the static-export rules.
import type {} from '@rootnative/web/unstable-min-width'

/**
 * Props that `@rootnative/web` writes to the DOM node and the react-native types
 * do not declare, because they do nothing on iOS and Android.
 *
 * Verified against the installed `@rootnative/web`, not assumed: its `llms.txt`
 * says that `dataSet` works and that its types do not declare it.
 *
 * `onFocus` and `onBlur` used to be declared here too. React Native 0.86 has
 * both on `ViewProps` itself, so the local copy is gone. `hrefAttrs` went the
 * same way, because `@rootnative/components` declares it. A second declaration
 * with a different type fails with TS2717.
 */
declare module 'react-native' {
  interface ViewProps {
    /**
     * Writes each key out as a `data-*` attribute. This site needs it so
     * `app/+html.tsx` can reach the animated elements with plain CSS.
     */
    dataSet?: Record<string, string | number | undefined>
  }

  interface ViewStyle {
    /** The space that the browser keeps above an element when an address with its `#id` opens. */
    scrollMarginTop?: number
    /** Gives an element a layer of its own in the browser. See `OWN_LAYER` in `lib/motion.ts`. */
    willChange?: 'transform'
  }

  interface TextProps {
    /** The same for a text, as the title of `components/home-hero.tsx`. */
    dataSet?: Record<string, string | number | undefined>
  }

  interface ImageProps {
    /**
     * The `loading` attribute of the `<img>`. `lazy` also stops the image
     * preload that React adds to the server HTML.
     */
    loading?: 'eager' | 'lazy'
  }
}
