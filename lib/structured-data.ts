import type { JsonLd } from '@rootnative/seo'
import { organization, webSite } from '@rootnative/seo/schema'

import { LIBRARIES, LINKS, SOCIAL } from './libraries'
import type { ShowcasePlatform } from './showcase'
import type { ShowcaseApp } from './showcase-apps'
import { MAINTAINER, ORG_LOGO, PAGE_DESCRIPTION, site } from './site'

/**
 * The JSON-LD of the site: what a search engine reads to know who Root Native
 * is, what it makes, and which apps use it. The builders of `@rootnative/seo`
 * have the organisation and the site. The lists are written here, because the
 * package has no builder for them, and `JsonLd` takes any key.
 *
 * None of this gives a rich result in a search page. It names the things on
 * the page and how they relate, which helps a search engine and an AI
 * assistant to describe the projects correctly.
 */

/** One address for the organisation, so each other object can point to it. */
const ORG_ID = `${site.url}/#organization`

/** The profiles of the organisation on other sites. */
const PROFILES = [
  LINKS.org,
  'https://www.npmjs.com/org/rootnative',
  ...SOCIAL.filter(({ profile }) => profile).map(({ url }) => url),
]

/** The organisation and the site, for the home page. */
export function siteData(): JsonLd[] {
  return [
    {
      ...organization({ name: site.name, url: site.url, logo: ORG_LOGO, sameAs: PROFILES }),
      '@id': ORG_ID,
      description: PAGE_DESCRIPTION,
      // `organization()` takes no founder.
      founder: { '@type': 'Person', ...MAINTAINER },
    },
    {
      ...webSite({ name: site.name, url: site.url }),
      description: PAGE_DESCRIPTION,
      inLanguage: 'en',
      publisher: { '@id': ORG_ID },
    },
  ]
}

/** The projects of the home page, in the order of the page. Each one is source code with a repository. */
export function projectList(): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Root Native projects',
    itemListElement: LIBRARIES.map(
      ({ name, npmPackage, kind, description, githubUrl, docsUrl }, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        item: {
          '@type': 'SoftwareSourceCode',
          name: npmPackage ?? name,
          alternateName: name,
          description,
          keywords: kind,
          url: docsUrl ?? githubUrl,
          codeRepository: githubUrl,
          programmingLanguage: 'TypeScript',
          runtimePlatform: 'React Native',
          publisher: { '@id': ORG_ID },
        },
      }),
    ),
  }
}

const SYSTEMS: Record<ShowcasePlatform, string> = { ios: 'iOS', android: 'Android', web: 'Web' }

/**
 * The apps of the showcase, in the order of the page. An entry has no price
 * and no rating, so an app gets no rich result: the list only names the apps.
 */
export function appList(apps: ShowcaseApp[]): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Apps built with Root Native',
    itemListElement: apps.map(({ name, tagline, platforms, links, icon }, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      item: {
        '@type': 'SoftwareApplication',
        name,
        description: tagline,
        image: icon,
        operatingSystem: platforms.map((platform) => SYSTEMS[platform]).join(', '),
        url: links.web ?? links.playStore ?? links.appStore ?? links.source,
        installUrl: links.playStore ?? links.appStore,
      },
    })),
  }
}
