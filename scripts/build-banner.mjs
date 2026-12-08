#!/usr/bin/env node
// Builds the banner at the top of the README, in a light and a dark copy: the
// wordmark of the site on the grass, with a strip of soil and roots under it.
//
//   yarn build:banner
//
// The README is text: what Root Native is, the projects, and how to install
// each one. The banner is its one image, so it stays short.
//
// The banner draws the wordmark as the home page does (`components/wordmark.tsx`):
// the paths of lib/wordmark.ts (`yarn build:wordmark`), the two o's as the ends
// of logs, the leaf of the logo as the dot of the i, and the "Your app" label.
// The values below mirror that file and `GROUND` in lib/theme.ts: change them
// together.
//
// The README picks a copy with `<picture>` and `prefers-color-scheme`, which
// GitHub maps to the GitHub theme of the reader. Above the ground the banner is
// transparent, so it sits on the page. Don't edit the output: run this again.

import { writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const ASSET_DIR = path.join(ROOT, 'assets')

const {
  WORDMARK_GLYPHS: GLYPHS,
  WORDMARK_TRACKING: TRACKING,
  WORDMARK_X_HEIGHT: X_HEIGHT,
  WORDMARK_CAP_HEIGHT: CAP_HEIGHT,
} = await import('../lib/wordmark.ts')

const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"

/** `GROUND` in lib/theme.ts: the grass, the soil and the wood, the same in both themes. */
const SOIL = {
  soil: '#3b2b1f',
  soilDeep: '#30241a',
  pebbles: ['#5a4636', '#4a3a2c', '#6b5442', '#3f3125'],
  grass: ['#6f9a3a', '#8bb546', '#5f8a32'],
  leaf: ['#507830', '#b0d058'],
  root: '#e8dcc6',
  wood: {
    bark: '#4a3322',
    barkLine: '#2b1d12',
    sapwood: '#e6c690',
    heart: '#d9ad72',
    heartEdge: '#c39158',
    ring: '#a5763f',
    pith: '#6e4a2c',
  },
}

/**
 * Above the ground, on the GitHub page (#ffffff or #0d1117): the ink of the
 * site and its green for text, each at 4.5:1 or more there.
 */
const ABOVE = {
  light: { ink: '#1e1a15', muted: '#5e5e5e', green: '#476e29' },
  dark: { ink: '#f4f0e6', muted: '#a3a3a3', green: '#a6cc52' },
}

/** The design width of the site, so the values of `components/wordmark.tsx` carry over. */
const W = 1120

/** `FILL` and `LEAF_SCALE` in components/wordmark.tsx. */
const FILL = 0.82
const LEAF_SCALE = 2.12

/** The depth of the strip of soil under the grass. */
const SOIL_DEPTH = 76

const round = (n) => Math.round(n * 100) / 100

function glyph(char) {
  const found = GLYPHS[char]
  if (!found) {
    throw new Error(`lib/wordmark.ts has no glyph for "${char}": run yarn build:wordmark`)
  }
  return found
}

function lineWidth(text) {
  const chars = [...text]
  const advance = chars.slice(0, -1).reduce((sum, c) => sum + glyph(c).advance + TRACKING, 0)
  return advance + glyph(chars[chars.length - 1]).right
}

/** `wordmarkGeometry('line')` in components/wordmark.tsx. */
function wordmarkGeometry() {
  const text = 'Root Natıve'
  const scale = (W * FILL) / lineWidth(text)
  const unit = scale / LEAF_SCALE
  const baseline = Math.ceil(X_HEIGHT * scale + 112 * unit + 6 + 22)
  let x = 0
  const glyphs = [...text].map((char) => {
    const g = glyph(char)
    const placed = { char, x: x * scale, center: (x + (g.left + g.right) / 2) * scale }
    x += g.advance + TRACKING
    return placed
  })
  const i = glyphs.find(({ char }) => char === 'ı')
  return {
    scale,
    unit,
    baseline,
    width: lineWidth(text) * scale,
    glyphs,
    leaf: { x: i.center, y: baseline - X_HEIGHT * scale },
    groundLetters: glyphs
      .filter(({ char }) => char !== ' ' && char !== 'ı')
      .map(({ center }) => center),
  }
}

/** `Log` in components/wordmark.tsx: the end of a log in place of an o. */
function log(id, cx, cy, rx, ry) {
  const { wood } = SOIL
  const inner = 0.56
  const ticks = Array.from({ length: 16 }, (_, index) => {
    const angle = (index / 16) * Math.PI * 2 + ((index * 7) % 5) * 0.05
    const from = inner + 0.1 + ((index * 3) % 4) * 0.03
    const to = 0.9 - ((index * 5) % 3) * 0.07
    return `M${round(cx + Math.cos(angle) * rx * from)} ${round(cy + Math.sin(angle) * ry * from)}L${round(cx + Math.cos(angle + 0.04) * rx * to)} ${round(cy + Math.sin(angle + 0.04) * ry * to)}`
  })
  const at = (radius, angle) =>
    `${round(cx + Math.cos(angle) * rx * inner * radius)} ${round(cy + Math.sin(angle) * ry * inner * radius)}`
  const crack = `M${at(1, -0.9)} L${at(0.78, -0.82)} L${at(0.62, -0.95)} L${at(0.44, -0.86)}`
  const rings = [0.8, 0.6, 0.42, 0.25]
    .map(
      (ring) =>
        `<ellipse cx="${round(cx + rx * 0.02)}" cy="${round(cy - ry * 0.02)}" rx="${round(rx * inner * ring)}" ry="${round(ry * inner * ring * 0.96)}" stroke="${wood.ring}" stroke-width="${round(rx * 0.02)}"/>`,
    )
    .join('\n  ')
  return `<defs><radialGradient id="${id}-heart" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="${wood.heart}"/><stop offset="1" stop-color="${wood.heartEdge}"/></radialGradient></defs>
  <ellipse cx="${round(cx)}" cy="${round(cy)}" rx="${round(rx)}" ry="${round(ry)}" fill="${wood.bark}"/>
  <path d="${ticks.join('')}" stroke="${wood.barkLine}" stroke-width="${round(rx * 0.035)}" stroke-linecap="round"/>
  <ellipse cx="${round(cx)}" cy="${round(cy)}" rx="${round(rx * (inner + 0.05))}" ry="${round(ry * (inner + 0.05))}" fill="${wood.sapwood}"/>
  <ellipse cx="${round(cx)}" cy="${round(cy)}" rx="${round(rx * inner)}" ry="${round(ry * inner)}" fill="url(#${id}-heart)"/>
  ${rings}
  <ellipse cx="${round(cx + rx * 0.02)}" cy="${round(cy - ry * 0.02)}" rx="${round(rx * 0.05)}" ry="${round(ry * 0.05)}" fill="${wood.pith}"/>
  <path d="${crack}" stroke="${wood.barkLine}" stroke-width="${round(rx * 0.045)}" stroke-linecap="round" stroke-linejoin="round"/>`
}

function arrowPath(from, via, to, head) {
  const angle = Math.atan2(to[1] - via[1], to[0] - via[0])
  const wing = (turn) =>
    `${round(to[0] - Math.cos(angle + turn) * head)} ${round(to[1] - Math.sin(angle + turn) * head)}`
  return {
    line: `M${round(from[0])} ${round(from[1])} Q${round(via[0])} ${round(via[1])} ${round(to[0])} ${round(to[1])}`,
    head: `M${wing(0.5)} L${round(to[0])} ${round(to[1])} L${wing(-0.5)}`,
  }
}

/** `hairRoot` in components/root-network.tsx: a short root under a letter. */
function hairRoot(x, index) {
  const length = 30 + ((index * 37) % 34)
  const bend = (index % 2 ? 1 : -1) * (8 + ((index * 13) % 12))
  return `M${round(x)} 0 C${round(x)} ${length * 0.5} ${round(x + bend)} ${length * 0.7} ${round(x + bend * 1.4)} ${length}`
}

function banner(scheme) {
  const colors = ABOVE[scheme]
  const { scale, unit: u, baseline, width, glyphs, leaf, groundLetters } = wordmarkGeometry()
  // The wordmark is centred: a banner has no column of text beside it.
  const dx = (W - width) / 2
  const ground = baseline + 4
  const height = ground + 14 + SOIL_DEPTH

  const letters = glyphs
    .map(({ char, x }, index) => {
      if (char === ' ') {
        return ''
      }
      const g = glyph(char)
      if (char === 'o') {
        return log(
          `log-${index}`,
          x + ((g.left + g.right) / 2) * scale,
          baseline + ((g.top + g.bottom) / 2) * scale,
          ((g.right - g.left) / 2) * scale,
          ((g.bottom - g.top) / 2) * scale,
        )
      }
      return `<path d="${g.d}" transform="translate(${round(x)} ${baseline}) scale(${round(scale * 1000) / 1000})" fill="${colors.ink}"/>`
    })
    .join('\n  ')

  const p = (x, y) => `${round(leaf.x + x * u)} ${round(leaf.y - y * u)}`
  const capTop = baseline - CAP_HEIGHT * scale
  const labelRight = leaf.x - 124 * u
  const arrow = arrowPath(
    [labelRight + 8 * u, capTop - 30],
    [leaf.x - 84 * u, leaf.y - 112 * u],
    [leaf.x - 44 * u, leaf.y - 84 * u],
    9 * u,
  )

  // Under the i, four roots leave for the projects below, and fade on their way.
  const ox = leaf.x
  const roots = [-330, -120, 90, 300].map(
    (reach, index) =>
      `<path d="M${round(ox)} 0 C${round(ox)} 30 ${round(ox + reach * 0.6)} 40 ${round(ox + reach)} ${SOIL_DEPTH}" stroke-width="${index % 3 ? 5 : 6}"/>`,
  )
  const hair = groundLetters.map(
    (x, index) => `<path d="${hairRoot(x, index)}" stroke-width="2.5" opacity="0.55"/>`,
  )

  return `<svg width="${W}" height="${height}" viewBox="0 0 ${W} ${height}" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Root Native">
  <defs>
    <linearGradient id="leaf" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="${SOIL.leaf[0]}"/><stop offset="1" stop-color="${SOIL.leaf[1]}"/></linearGradient>
    <linearGradient id="soil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${SOIL.soil}"/><stop offset="1" stop-color="${SOIL.soilDeep}"/></linearGradient>
    <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${SOIL.root}" stop-opacity="0.92"/><stop offset="1" stop-color="${SOIL.root}" stop-opacity="0.15"/></linearGradient>
    <pattern id="pebbles" width="90" height="70" patternUnits="userSpaceOnUse">
      <circle cx="12" cy="14" r="2" fill="${SOIL.pebbles[0]}"/><circle cx="58" cy="40" r="3" fill="${SOIL.pebbles[1]}"/><circle cx="80" cy="12" r="1.5" fill="${SOIL.pebbles[2]}"/><circle cx="30" cy="58" r="2.5" fill="${SOIL.pebbles[3]}"/>
    </pattern>
    <pattern id="grass" width="14" height="14" patternUnits="userSpaceOnUse">
      <rect width="6" height="14" fill="${SOIL.grass[0]}"/><rect x="6" width="3" height="14" fill="${SOIL.grass[1]}"/><rect x="9" width="5" height="14" fill="${SOIL.grass[2]}"/>
    </pattern>
  </defs>
  <rect y="${ground}" width="${W}" height="14" fill="url(#grass)"/>
  <rect y="${ground + 14}" width="${W}" height="${SOIL_DEPTH}" fill="url(#soil)"/>
  <rect y="${ground + 14}" width="${W}" height="${SOIL_DEPTH}" fill="url(#pebbles)" opacity="0.7"/>
  <g transform="translate(${round(dx)} 0)">
  ${letters}
  <path d="M${p(0, 4)} C${p(0, 22)} ${p(2, 34)} ${p(4, 48)}" stroke="${SOIL.grass[2]}" stroke-width="${round(8 * u)}" stroke-linecap="round"/>
  <path d="M${p(4, 40)} C${p(-30, 46)} ${p(-58, 76)} ${p(-58, 112)} C${p(-18, 108)} ${p(6, 80)} ${p(4, 40)}Z" fill="url(#leaf)"/>
  <path d="M${p(4, 48)} C${p(36, 76)} ${p(78, 80)} ${p(110, 66)} C${p(88, 28)} ${p(40, 20)} ${p(4, 48)}Z" fill="url(#leaf)"/>
  <g stroke="${colors.green}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
    <path d="${arrow.line}"/>
    <path d="${arrow.head}"/>
  </g>
  <text x="${round(labelRight)}" y="${round(capTop - 30)}" text-anchor="end" font-family="${FONT}" font-size="16" font-weight="800" fill="${colors.ink}">Your app</text>
  <text x="${round(labelRight)}" y="${round(capTop - 12)}" text-anchor="end" font-family="${FONT}" font-size="12" fill="${colors.muted}">grows on these roots</text>
  <g transform="translate(0 ${ground + 14})" stroke-linecap="round">
    <g stroke="${SOIL.root}">
    ${hair.join('\n    ')}
    </g>
    <g stroke="url(#fade)">
    ${roots.join('\n    ')}
    </g>
  </g>
  </g>
</svg>
`
}

for (const scheme of Object.keys(ABOVE)) {
  const file = `readme-banner-${scheme}.svg`
  writeFileSync(path.join(ASSET_DIR, file), banner(scheme))
  console.log(`  assets/${file}`)
}
