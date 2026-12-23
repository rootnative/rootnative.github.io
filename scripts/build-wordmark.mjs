#!/usr/bin/env node
// Writes lib/wordmark.ts: the glyphs of the "Root Natıve" wordmark as fixed
// SVG paths, from Inter Black.
//
//   yarn build:wordmark
//
// Why fixed paths and not live text: the hero sets the leaf of the logo in
// place of the dot of the i, so the page has to know where the i is. Live text
// takes the font of the platform, and each font puts the i somewhere else.
//
// The font is read as data: Node's zlib opens the WOFF tables, and the
// TrueType outline rules below turn each glyph into a path. No code from the
// font package runs. Inter is under the SIL Open Font License 1.1, which
// allows its use in a logo. Kerning (GPOS) is not read; the wordmark has a
// fixed tracking instead.

import { writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { inflateSync } from 'node:zlib'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const OUT = path.join(ROOT, 'lib', 'wordmark.ts')
const FONT_URL = 'https://unpkg.com/@fontsource/inter@5.1.0/files/inter-latin-900-normal.woff'

// The dotless i (U+0131) is on purpose: the leaf is its dot.
const TEXT = 'Root Natıve'
// The year beside the wordmark at the new year.
const DIGITS = '0123456789'
const SIZE = 100
const TRACKING = -0.045

const round = (n) => Math.round(n * 100) / 100

function readTables(woff) {
  if (woff.readUInt32BE(0) !== 0x774f4646) {
    throw new Error('not a WOFF 1.0 file')
  }
  const tables = {}
  for (let i = 0; i < woff.readUInt16BE(12); i++) {
    const at = 44 + i * 20
    const tag = woff.toString('latin1', at, at + 4)
    const offset = woff.readUInt32BE(at + 4)
    const compLength = woff.readUInt32BE(at + 8)
    const origLength = woff.readUInt32BE(at + 12)
    const raw = woff.subarray(offset, offset + compLength)
    tables[tag] = compLength < origLength ? inflateSync(raw) : Buffer.from(raw)
  }
  return tables
}

/** The glyph index of a code point, from a format 4 cmap subtable. */
function glyphIndex(cmap, code) {
  const count = cmap.readUInt16BE(2)
  for (let i = 0; i < count; i++) {
    const platform = cmap.readUInt16BE(4 + i * 8)
    const encoding = cmap.readUInt16BE(6 + i * 8)
    const offset = cmap.readUInt32BE(8 + i * 8)
    if (
      cmap.readUInt16BE(offset) !== 4 ||
      !(platform === 0 || (platform === 3 && encoding === 1))
    ) {
      continue
    }
    const segX2 = cmap.readUInt16BE(offset + 6)
    const ends = offset + 14
    const starts = ends + segX2 + 2
    const deltas = starts + segX2
    const ranges = deltas + segX2
    for (let s = 0; s < segX2 / 2; s++) {
      if (code > cmap.readUInt16BE(ends + s * 2)) {
        continue
      }
      const start = cmap.readUInt16BE(starts + s * 2)
      if (code < start) {
        return 0
      }
      const delta = cmap.readInt16BE(deltas + s * 2)
      const rangeOffset = cmap.readUInt16BE(ranges + s * 2)
      if (rangeOffset === 0) {
        return (code + delta) & 0xffff
      }
      const glyph = cmap.readUInt16BE(ranges + s * 2 + rangeOffset + (code - start) * 2)
      return glyph === 0 ? 0 : (glyph + delta) & 0xffff
    }
  }
  throw new Error('the font has no format 4 Unicode cmap')
}

/** The contours of a simple or composite glyph, as lists of `{ x, y, on }` in font units. */
function contours(tables, index) {
  const longLoca = tables.head.readInt16BE(50) === 1
  const loca = (g) =>
    longLoca ? tables.loca.readUInt32BE(g * 4) : tables.loca.readUInt16BE(g * 2) * 2
  const start = loca(index)
  const end = loca(index + 1)
  if (start === end) {
    return []
  }
  const b = tables.glyf.subarray(start, end)
  const count = b.readInt16BE(0)

  if (count < 0) {
    const out = []
    let p = 10
    let more = true
    while (more) {
      const flags = b.readUInt16BE(p)
      const component = b.readUInt16BE(p + 2)
      p += 4
      if (!(flags & 2)) {
        throw new Error('point-matched components are not handled')
      }
      const dx = flags & 1 ? b.readInt16BE(p) : b.readInt8(p)
      const dy = flags & 1 ? b.readInt16BE(p + 2) : b.readInt8(p + 1)
      p += flags & 1 ? 4 : 2
      if (flags & (8 | 0x40 | 0x80)) {
        throw new Error('scaled components are not handled')
      }
      for (const contour of contours(tables, component)) {
        out.push(contour.map(({ x, y, on }) => ({ x: x + dx, y: y + dy, on })))
      }
      more = Boolean(flags & 0x20)
    }
    return out
  }

  const endPoints = Array.from({ length: count }, (_, i) => b.readUInt16BE(10 + i * 2))
  const points = count ? endPoints[count - 1] + 1 : 0
  let p = 10 + count * 2
  p += 2 + b.readUInt16BE(p)
  const flags = []
  while (flags.length < points) {
    const flag = b[p++]
    flags.push(flag)
    if (flag & 8) {
      for (let repeat = b[p++]; repeat > 0; repeat--) {
        flags.push(flag)
      }
    }
  }
  const coordinates = (short, same) => {
    const values = []
    let value = 0
    for (const flag of flags) {
      if (flag & short) {
        const delta = b[p++]
        value += flag & same ? delta : -delta
      } else if (!(flag & same)) {
        value += b.readInt16BE(p)
        p += 2
      }
      values.push(value)
    }
    return values
  }
  const xs = coordinates(2, 16)
  const ys = coordinates(4, 32)
  const out = []
  let from = 0
  for (const last of endPoints) {
    out.push(
      xs
        .slice(from, last + 1)
        .map((x, k) => ({ x, y: ys[from + k], on: Boolean(flags[from + k] & 1) })),
    )
    from = last + 1
  }
  return out
}

/**
 * One closed contour as SVG path data. Two off-curve points in a row have an
 * implied on-curve point halfway between them, as TrueType defines.
 */
function contourPath(points, scale) {
  const at = (pt) => `${round(pt.x * scale)} ${round(-pt.y * scale)}`
  const halfway = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, on: true })
  const firstOn = points.findIndex((pt) => pt.on)
  const ordered =
    firstOn === -1 ? points : [...points.slice(firstOn + 1), ...points.slice(0, firstOn)]
  const start = firstOn === -1 ? halfway(points[0], points[points.length - 1]) : points[firstOn]
  let d = `M${at(start)}`
  let control = null
  for (const pt of [...ordered, start]) {
    if (pt.on) {
      d += control ? `Q${at(control)} ${at(pt)}` : `L${at(pt)}`
      control = null
    } else if (control) {
      const middle = halfway(control, pt)
      d += `Q${at(control)} ${at(middle)}`
      control = pt
    } else {
      control = pt
    }
  }
  return `${d}Z`
}

async function main() {
  const response = await fetch(FONT_URL)
  if (!response.ok) {
    throw new Error(`${FONT_URL} answered ${response.status}`)
  }
  const tables = readTables(Buffer.from(await response.arrayBuffer()))
  const unitsPerEm = tables.head.readUInt16BE(18)
  const scale = SIZE / unitsPerEm
  const metrics = tables.hhea.readUInt16BE(34)
  const advance = (g) => tables.hmtx.readUInt16BE(4 * Math.min(g, metrics - 1))
  const os2 = tables['OS/2']

  const glyphs = {}
  for (const char of new Set(TEXT + DIGITS)) {
    const index = glyphIndex(tables.cmap, char.codePointAt(0))
    const shape = contours(tables, index)
    const all = shape.flat()
    glyphs[char] = {
      d: shape.map((contour) => contourPath(contour, scale)).join(''),
      advance: round(advance(index) * scale),
      left: all.length ? round(Math.min(...all.map((pt) => pt.x)) * scale) : 0,
      right: all.length ? round(Math.max(...all.map((pt) => pt.x)) * scale) : 0,
      // Font units go up and SVG units go down, so the highest point is the top.
      top: all.length ? round(-Math.max(...all.map((pt) => pt.y)) * scale) : 0,
      bottom: all.length ? round(-Math.min(...all.map((pt) => pt.y)) * scale) : 0,
    }
  }

  // The output keeps Prettier's style, so `yarn verify` passes on a fresh build:
  // a key in quotes only when it isn't a name.
  const key = (char) => (/^\p{L}$/u.test(char) ? char : `'${char}'`)
  const body = Object.entries(glyphs)
    .map(
      ([char, g]) =>
        `  ${key(char)}: {\n    d: '${g.d}',\n    advance: ${g.advance},\n    left: ${g.left},\n    right: ${g.right},\n    top: ${g.top},\n    bottom: ${g.bottom},\n  },`,
    )
    .join('\n')

  writeFileSync(
    OUT,
    `// Written by scripts/build-wordmark.mjs from Inter Black (SIL Open Font License 1.1).
// Do not edit by hand: run \`yarn build:wordmark\`.

/** The font size of the paths below. The wordmark scales them. */
export const WORDMARK_SIZE = ${SIZE}

/** The space after each glyph, at \`WORDMARK_SIZE\`. */
export const WORDMARK_TRACKING = ${round(TRACKING * SIZE)}

/** The height of a lowercase letter: the top of the i, where the leaf sits. */
export const WORDMARK_X_HEIGHT = ${round(os2.readInt16BE(86) * scale)}

/** The height of a capital letter. */
export const WORDMARK_CAP_HEIGHT = ${round(os2.readInt16BE(88) * scale)}

export interface WordmarkGlyph {
  /** The outline, with the origin at the left end of the baseline. */
  d: string
  advance: number
  /** The edges of the ink. A top above the baseline is negative. */
  left: number
  right: number
  top: number
  bottom: number
}

export const WORDMARK_GLYPHS: Record<string, WordmarkGlyph> = {
${body}
}
`,
  )
  console.log(`  lib/wordmark.ts  ${Object.keys(glyphs).length} glyphs, ${unitsPerEm} units per em`)
}

await main()
