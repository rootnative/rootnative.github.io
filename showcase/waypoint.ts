import type { ShowcaseEntry } from '../lib/showcase'

const FILES = 'https://raw.githubusercontent.com/raajnadar/waypoint/main'

export default {
  name: 'Waypoint',
  tagline: 'Find a trek in the Sahyadri range of Maharashtra, and plan the day.',
  author: 'raajnadar',
  packages: [
    '@rootnative/components',
    '@rootnative/core',
    '@rootnative/impulse',
    '@rootnative/inertia',
    '@rootnative/web-expo',
  ],
  platforms: ['ios', 'android', 'web'],
  links: {
    source: 'https://github.com/raajnadar/waypoint',
    web: 'https://waypoint.raajnadar.in/',
  },
  icon: `${FILES}/assets/icon.png`,
  screenshots: [
    {
      url: `${FILES}/.github/assets/screenshots/phone-home-light.jpg`,
      darkUrl: `${FILES}/.github/assets/screenshots/phone-home-dark.jpg`,
      alt: 'The list of treks on a phone, with the photo, grade, time up and climb of each trek',
    },
    {
      url: `${FILES}/.github/assets/screenshots/phone-trek-light.jpg`,
      darkUrl: `${FILES}/.github/assets/screenshots/phone-trek-dark.jpg`,
      alt: 'The Harishchandragad page on a phone, with the route, the trail facts and the start time',
    },
    {
      url: `${FILES}/.github/assets/screenshots/phone-map-light.jpg`,
      darkUrl: `${FILES}/.github/assets/screenshots/phone-map-dark.jpg`,
      alt: 'The map on a phone, with one dot for each trek in the colour of its grade',
    },
  ],
  added: '2026-12-18',
} satisfies ShowcaseEntry
