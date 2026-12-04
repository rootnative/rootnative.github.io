#!/usr/bin/env node
// Builds the seven project cards in the README from each project's own mark.
//
//   yarn build:cards
//
// Why this script exists, given that CLAUDE.md says this repository keeps no
// copy of a library mark. That rule is about what the SITE draws: the app reads
// every mark from `raw.githubusercontent.com` at view time, so a mark that
// changes upstream reaches a visitor without a release here. A README cannot do
// that. GitHub serves `assets/card-*.svg` as an image, and an image may not
// fetch a second image, so the one place a mark can live in a README card is
// inside the file.
//
// So these files are copies, and this script is what keeps them honest --
// the same call `build-icons.mjs` makes for the four icon slots. They are
// DERIVED, never authored: when a mark changes in its own repo, the fix is to
// re-run this and commit the output, not to edit an SVG.
//
// The card design follows `components/library-card.tsx`, so the README and the
// site show the same card: the chisel cut, the side faces, the mark on a plain surface, the
// name, the npm package, a status pill, the description, the meta line, and the
// Docs and GitHub buttons. The cut sizes are `CUT` in `lib/chisel.ts`. Two
// parts of that card cannot cross over. The live preview needs a running app,
// and the version pill would be a number frozen at build time -- the README
// carries shields.io badges for versions instead, which are fetched when the
// page is viewed.
//
// Colours are the dark scheme of the site's own theme, read from
// `@rootnative/core` so the two cannot drift.

import { writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { createMaterialTheme } from '@rootnative/core/create-theme'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const ASSET_DIR = path.join(ROOT, 'assets')
const RAW = 'https://raw.githubusercontent.com'

// The dark values of `ACCENTS` in lib/theme.ts. A README is always dark art,
// so only the dark scheme is read.
const ACCENT = {
  text: '#f2f2f2',
  side: '#bdbdbd',
  soft: '#333333',
  onSoft: '#f2f2f2',
  line: '#f2f2f2',
}

// The seed, the options and the dark rule of lib/theme.ts: a card is one step
// lighter than the page, and the primary roles come from `ACCENTS`.
const { colors: generated } = createMaterialTheme('#ffb300', {
  variant: 'vibrant',
  surfaceTone: 'neutral',
}).darkTheme
const C = {
  ...generated,
  surface: generated.surfaceContainer,
  primary: ACCENT.text,
  primaryContainer: ACCENT.soft,
  onPrimaryContainer: ACCENT.onSoft,
}

const W = 584
const H = 264
const PAD = 24
const RIGHT = W - PAD
const MARK_SIZE = 44

// `CUT` in lib/chisel.ts.
const CUT = { button: 12, card: 32 }

// `DEPTH` in lib/depth.ts. The side faces go past the card, so the image is
// larger than the card by the card depth.
const DEPTH = { button: 4, card: 8 }

// `SHADE` in lib/depth.ts: the brightness of the face below the cut and of the
// bottom face. The right face keeps the side colour.
const SHADE = { cut: 0.8, bottom: 0.6 }

// The site's font stack, which is what the type tokens carry.
const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
// `MONO_FONT` in lib/typography.ts.
const MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'

// One container role per status, from `library-card.tsx`.
const STATUS_COLORS = {
  stable: { bg: C.primaryContainer, fg: C.onPrimaryContainer },
  experimental: { bg: C.surfaceVariant, fg: C.onSurfaceVariant },
  'in the lab': { bg: C.surfaceVariant, fg: C.onSurfaceVariant },
}

// The `s` button size tokens from @rootnative/components.
const BUTTON = { height: 40, padding: 16, gap: 8, icon: 20 }

const GITHUB_PATH =
  'M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12'
// MDI `arrow-top-right`, the icon of the Docs button.
const ARROW_PATH = 'M5,17.59L15.59,7H9V5H19V15H17V8.41L6.41,19L5,17.59Z'

/**
 * The cards, in the order of `LIBRARIES` in lib/libraries.ts.
 *
 * `description`, `meta` and `install` mirror that file. `description` is broken
 * into lines by hand, because SVG text does not wrap. `featured` is the same flag the site reads, and here
 * it only picks the larger type roles. `docs` is true for a library with a
 * `docsUrl`.
 *
 * The mark is the `-dark` variant of each repo's brand art. The site reads the
 * light `*-mark.png`, because it renders on both schemes; a README card is dark
 * in either, so it takes the variant built for a dark ground.
 */
const CARDS = [
  {
    file: 'card-web.svg',
    name: 'web',
    id: 'web',
    mark: `${RAW}/rootnative/web/main/assets/brand/web-mark-dark.svg`,
    npmPackage: '@rootnative/web',
    install: 'npm install @rootnative/web-expo',
    description: [
      'A standalone web runtime for React Native. You write',
      'react-native, and it runs in the browser as a real web app.',
    ],
    meta: 'In place of react-native-web',
    featured: true,
    docs: true,
    label: 'web — a standalone web runtime for React Native apps',
  },
  {
    file: 'card-ui.svg',
    name: 'ui',
    id: 'ui',
    mark: `${RAW}/rootnative/ui/main/assets/brand/rootnative-mark-dark.svg`,
    npmPackage: '@rootnative/components',
    install: 'npx rootnative create my-app',
    description: [
      'Material Design 3 components that take any design',
      'system. Swap the theme, keep the API.',
    ],
    meta: 'Components, theme engine, icons and a CLI',
    featured: true,
    docs: true,
    label: 'ui — Material Design 3 components that take any design system',
  },
  {
    file: 'card-inertia.svg',
    name: 'inertia',
    id: 'inertia',
    mark: `${RAW}/rootnative/inertia/main/assets/brand/inertia-mark-dark.svg`,
    npmPackage: '@rootnative/inertia',
    install: 'npx expo install @rootnative/inertia',
    description: [
      'Animations as props. No shared values, no worklets,',
      'no useAnimatedStyle to write.',
    ],
    meta: 'Built on react-native-reanimated',
    featured: true,
    docs: true,
    label: 'inertia — animations as props, built on Reanimated',
  },
  {
    file: 'card-impulse.svg',
    name: 'impulse',
    id: 'impulse',
    mark: `${RAW}/rootnative/impulse/main/assets/brand/impulse-mark-dark.svg`,
    npmPackage: '@rootnative/impulse',
    install: 'npx expo install @rootnative/impulse',
    description: [
      'Gestures as intents. You write a tap, a drag or a long press,',
      'not a builder chain.',
    ],
    meta: 'Built on react-native-gesture-handler',
    docs: true,
    label: 'impulse — gestures as intents for React Native',
  },
  {
    file: 'card-devhub.svg',
    name: 'devhub',
    id: 'devhub',
    mark: `${RAW}/rootnative/devhub/main/assets/brand/devhub-mark-dark.svg`,
    npmPackage: '@rootnative/devhub',
    install: 'npm install --global @rootnative/devhub',
    description: [
      'Keep every Expo dev build on your machine. Find the one',
      'that matches your code, and launch it.',
    ],
    meta: 'A CLI and a local page',
    docs: true,
    label: 'devhub — keep every Expo dev build, and launch any one',
  },
  {
    file: 'card-loupe.svg',
    name: 'loupe',
    id: 'loupe',
    mark: null,
    npmPackage: '@rootnative/loupe',
    install: 'npx -y @rootnative/loupe mcp',
    description: [
      'Layout checks for iOS and Android, built for AI agents. Your',
      'agent gets exact numbers, not a guess from a screenshot.',
    ],
    meta: 'A CLI, an MCP server and a skill for your agent',
    label: 'loupe — layout checks for iOS and Android, built for AI agents',
  },
  {
    file: 'card-game-engine.svg',
    name: 'game-engine',
    id: 'ge',
    mark: `${RAW}/rootnative/game-engine/main/assets/brand/game-engine-mark-dark.svg`,
    npmPackage: '@rootnative/game-engine',
    install: 'npx expo install @rootnative/game-engine',
    description: [
      'A 2D and 3D engine that runs inside Expo Go. No custom',
      'native build, no eject.',
    ],
    meta: 'An ECS core, a Skia renderer and a three.js renderer',
    label: 'game-engine — a 2D and 3D engine that runs inside Expo Go',
  },
]

/** `statusFromVersion` in lib/libraries.ts, so both read a version the same way. */
function statusFromVersion(version) {
  if (!version) {
    return 'in the lab'
  }
  return version.includes('-') ? 'experimental' : 'stable'
}

async function fetchText(url) {
  const response = await fetch(url)
  if (!response.ok) {
    throw new Error(`${url} answered ${response.status}`)
  }
  return response.text()
}

/**
 * The published status of a package, read from the registry the way the site
 * reads it. A card is art, so a status baked in at build time is the most this
 * medium can carry.
 */
async function publishedStatus(npmPackage) {
  const body = await fetchText(`https://registry.npmjs.org/${npmPackage}/latest`)
  return statusFromVersion(JSON.parse(body).version)
}

/**
 * A brand mark, inlined at `size`.
 *
 * Every id inside it is prefixed, because seven cards go into one README and a
 * duplicate gradient id would make one card paint with another's gradient.
 */
function inlineMark(source, id, x, y, size) {
  const body = source
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/^[\s\S]*?<svg[^>]*>/, '')
    .replace(/<\/svg>\s*$/, '')
    .replace(/<title>[\s\S]*?<\/title>/g, '')
    .replace(/id="([^"]+)"/g, `id="${id}-$1"`)
    .replace(/url\(#([^)]+)\)/g, `url(#${id}-$1)`)
    .trim()
  return `  <g transform="translate(${x} ${y}) scale(${(size / 64).toFixed(5)})">\n${body}\n  </g>`
}

/**
 * The badge a card without a mark gets. Only `loupe` has none, so the icon is
 * its own: a magnifier inside the four corners of a scan frame, as the MDI
 * `magnify-scan` icon of the site card.
 */
function iconBadge(x, y, size) {
  const icon = 24
  const offset = (size - icon) / 2
  const stroke = `fill="none" stroke="${C.onPrimaryContainer}" stroke-width="2" stroke-linecap="square"`
  return `  <rect x="${x}" y="${y}" width="${size}" height="${size}" fill="${C.primaryContainer}"/>
  <g transform="translate(${x + offset} ${y + offset})">
    <path d="M3 8V3h5M16 3h5v5M21 16v5h-5M8 21H3v-5" ${stroke}/>
    <circle cx="11.5" cy="11.5" r="3.5" ${stroke}/>
    <path d="M14.2 14.2L17 17" ${stroke}/>
  </g>`
}

/**
 * Rough advance width of a string.
 *
 * SVG has no layout pass, so a pill and a button have to be sized before the
 * text goes in. This is an estimate for a system sans, and every box it sizes
 * is padded well past its error.
 */
function textWidth(text, size, weight) {
  return text.length * size * (weight >= 500 ? 0.55 : 0.53)
}

/** A hex colour at a CSS `brightness()`: each channel times `amount`. */
function shade(hex, amount) {
  const channels = [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * amount))
  return `#${channels.map((c) => c.toString(16).padStart(2, '0')).join('')}`
}

/**
 * The three side faces of a chiselled box, as `sideFaces` in lib/depth.ts
 * draws them: the outline of the box swept down and to the right by `depth`
 * at the bottom shade, then the face below the cut, then the right face.
 */
function sideFaces(x, y, width, height, cut, depth, color) {
  const right = x + width
  const bottom = y + height
  const outline = `M${x + cut} ${y}H${right}L${right + depth} ${y + depth}V${bottom - cut + depth}L${right - cut + depth} ${bottom + depth}H${x + depth}L${x} ${bottom}V${y + cut}Z`
  const cutFace = `M${right} ${bottom - cut}L${right + depth} ${bottom - cut + depth}L${right - cut + depth} ${bottom + depth}L${right - cut} ${bottom}Z`
  const rightFace = `M${right} ${y}L${right + depth} ${y + depth}V${bottom - cut + depth}L${right} ${bottom - cut}Z`
  return [
    `  <path d="${outline}" fill="${shade(color, SHADE.bottom)}"/>`,
    `  <path d="${cutFace}" fill="${shade(color, SHADE.cut)}"/>`,
    `  <path d="${rightFace}" fill="${color}"/>`,
  ].join('\n')
}

/** The outline of a box with the chisel cut: the top-left and bottom-right corners. */
function chiselPath(x, y, width, height, cut) {
  const right = x + width
  const bottom = y + height
  return `M${x + cut} ${y}H${right}V${bottom - cut}L${right - cut} ${bottom}H${x}V${y + cut}Z`
}

function statusPill(status, right, centerY) {
  const { bg, fg } = STATUS_COLORS[status]
  const height = 24
  const width = Math.round(textWidth(status, 11, 500) + 0.5 * status.length + 16)
  const x = right - width
  return `  <rect x="${x}" y="${centerY - height / 2}" width="${width}" height="${height}" fill="${bg}"/>
  <text x="${x + width / 2}" y="${centerY + 4}" text-anchor="middle" font-family="${FONT}" font-size="11" font-weight="500" letter-spacing="0.5" fill="${fg}">${status}</text>`
}

function buttonWidth(label) {
  return Math.round(
    BUTTON.padding + textWidth(label, 14, 500) + BUTTON.gap + BUTTON.icon + BUTTON.padding,
  )
}

function button(label, x, y, kind) {
  const width = buttonWidth(label)
  const { height, padding, icon } = BUTTON
  const tonal = kind === 'tonal'
  const fg = tonal ? ACCENT.onSoft : C.onSurface
  // A tonal Docs trails its icon; an outlined GitHub leads with its mark.
  const iconX = tonal ? x + width - padding - icon : x + padding
  const labelX = tonal ? x + padding : x + padding + icon + BUTTON.gap
  const sides = sideFaces(x, y, width, height, CUT.button, DEPTH.button, ACCENT.side)
  const surface = tonal
    ? `  <path d="${chiselPath(x + 0.5, y + 0.5, width - 1, height - 1, CUT.button)}" fill="${ACCENT.soft}" stroke="${ACCENT.line}"/>`
    : `  <path d="${chiselPath(x + 0.5, y + 0.5, width - 1, height - 1, CUT.button)}" fill="${C.surface}" stroke="${ACCENT.line}"/>`

  return `${sides}
${surface}
  <g transform="translate(${iconX} ${y + (height - icon) / 2}) scale(${(icon / 24).toFixed(5)})"><path d="${tonal ? ARROW_PATH : GITHUB_PATH}" fill="${fg}"/></g>
  <text x="${labelX}" y="${y + 25}" font-family="${FONT}" font-size="14" font-weight="500" letter-spacing="0.1" fill="${fg}">${label}</text>`
}

function card(spec, status, markSource) {
  const { name, id, npmPackage, install, description, meta, featured, docs, label } = spec
  // headlineSmall / titleLarge for the name, bodyLarge / bodyMedium for the
  // description: the two roles `library-card.tsx` picks by `featured`.
  const titleSize = featured ? 24 : 22
  const bodySize = featured ? 16 : 14
  const bodyLead = featured ? 24 : 20
  const rowCenter = PAD + MARK_SIZE / 2
  const textX = PAD + MARK_SIZE + 16
  const descTop = PAD + MARK_SIZE + 16
  const descBaseline = descTop + Math.round(bodyLead * 0.7)
  const metaBaseline = descTop + bodyLead * 2 + 28
  const buttonsY = H - PAD - BUTTON.height

  const lines = description
    .map((line, i) => `    <tspan x="${PAD}" y="${descBaseline + i * bodyLead}">${line}</tspan>`)
    .join('\n')

  const buttons = []
  let x = PAD
  if (docs) {
    buttons.push(button('Docs', x, buttonsY, 'tonal'))
    x += buttonWidth('Docs') + 8
  }
  buttons.push(button('GitHub', x, buttonsY, 'outlined'))

  return `<svg width="${W + DEPTH.card}" height="${H + DEPTH.card}" viewBox="0 0 ${W + DEPTH.card} ${H + DEPTH.card}" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${label}">
${sideFaces(0, 0, W, H, CUT.card, DEPTH.card, ACCENT.side)}
  <path d="${chiselPath(0.5, 0.5, W - 1, H - 1, CUT.card)}" fill="${C.surface}" stroke="${C.outlineVariant}"/>

${markSource ? inlineMark(markSource, id, PAD, PAD, MARK_SIZE) : iconBadge(PAD, PAD, MARK_SIZE)}

  <text x="${textX}" y="${rowCenter - 2}" font-family="${FONT}" font-size="${titleSize}" font-weight="700" fill="${C.onSurface}">${name}</text>
  <text x="${textX}" y="${rowCenter + 16}" font-family="${MONO}" font-size="12" fill="${C.onSurfaceVariant}">${npmPackage}</text>
${statusPill(status, RIGHT, rowCenter)}

  <text font-family="${FONT}" font-size="${bodySize}" letter-spacing="${featured ? 0.5 : 0.25}" fill="${C.onSurfaceVariant}">
${lines}
  </text>

  <text x="${PAD}" y="${metaBaseline}" font-family="${FONT}" font-size="12" font-weight="500" letter-spacing="0.5" fill="${C.onSurfaceVariant}">${meta}</text>
  <text x="${PAD}" y="${metaBaseline + 22}" font-family="${MONO}" font-size="12" fill="${C.onSurface}">${install}</text>

${buttons.join('\n')}
</svg>
`
}

async function main() {
  console.log(`Surface: ${C.surface}  outline: ${C.outlineVariant}`)
  for (const spec of CARDS) {
    const [markSource, status] = await Promise.all([
      spec.mark ? fetchText(spec.mark) : null,
      publishedStatus(spec.npmPackage),
    ])
    writeFileSync(path.join(ASSET_DIR, spec.file), card(spec, status, markSource))
    console.log(
      `  assets/${spec.file.padEnd(22)} ${status.padEnd(12)} ${spec.mark ? 'mark' : 'icon fallback'}`,
    )
  }
}

await main()
