import { defineSite, type PageMeta } from '@rootnative/seo'

/**
 * The page title is a sentence, not a page name, so the template keeps it as
 * written. The site name still reaches the share card through `og:site_name`.
 */
export const site = defineSite({
  name: 'Root Native',
  url: 'https://rootnative.org',
  locale: 'en_US',
  titleTemplate: (title) => title,
})

/** The person who builds and maintains Root Native. The footer and the JSON-LD name them. */
export const MAINTAINER = { name: 'Rajendran Nadar', url: 'https://github.com/raajnadar' }

export const PAGE_TITLE = 'Root Native — libraries that power React Native & Expo apps'

/** The logo of the organisation in the JSON-LD: the org avatar at 460 px, the largest size GitHub serves. */
export const ORG_LOGO = 'https://avatars.githubusercontent.com/rootnative?size=460'

/**
 * The share card: the image that a link to the site shows in other apps. It
 * is 1200 by 630, so the Twitter card is the large one. `yarn build:share-card`
 * writes the file to `public/`, which the export copies to the root of the site.
 */
export const SHARE_CARD = {
  image: `${site.url}/share-card.png`,
  imageSize: { width: 1200, height: 630 },
  imageAlt:
    'Root Native: strong roots for React Native and Expo apps. The name stands on grass, with roots in the soil below it.',
  twitterCard: 'summary_large_image',
} satisfies Pick<PageMeta, 'image' | 'imageSize' | 'imageAlt' | 'twitterCard'>

export const PAGE_DESCRIPTION =
  'Root Native builds open-source projects that power React Native & Expo apps — a web runtime, UI components, and animations without boilerplate, plus gestures, developer tools, and a game engine.'
