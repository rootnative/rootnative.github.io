#!/usr/bin/env node
// Builds the share card: the image that a link to the site shows on X,
// LinkedIn, Slack, Discord and in other apps.
//
//   yarn build:share-card
//
// The card is 1200 by 630, the size those apps ask for. It has the title of
// the home page above the README banner, which is the wordmark on the grass
// (`yarn build:banner`). Run this again after a change of the banner or of the
// title. The file goes to `public/`, which the export copies to the root of
// the site: `SHARE_CARD` in lib/site.ts names its address.
//
// It needs Chrome or Chromium, which turns the card from HTML into a PNG. The
// title is in the font of the system, so the build on another system gives
// other letter shapes. Don't edit the output: run this again.

import { execFileSync } from 'node:child_process'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { findChrome } from '@rootnative/seo/node'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const OUT = path.join(ROOT, 'public', 'share-card.png')
const WIDTH = 1200
const HEIGHT = 630

/** `GROUND.light` and `LEAF.text` in lib/theme.ts: the page, the ink, and the green for text. */
const PAGE = '#f4f0e6'
const INK = '#1e1a15'
const MUTED = '#5e5547'
const GREEN = '#476e29'

const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"

const banner = readFileSync(path.join(ROOT, 'assets', 'readme-banner-light.svg'), 'utf8')
// The banner fills the width of the card and stands on its bottom edge.
const bannerSize = banner.match(/viewBox="0 0 (\d+) (\d+)"/)
if (!bannerSize) {
  throw new Error('assets/readme-banner-light.svg has no viewBox: run yarn build:banner')
}
const bannerHeight = Math.round((WIDTH * Number(bannerSize[2])) / Number(bannerSize[1]))

const html = `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<style>
  html, body { margin: 0; width: ${WIDTH}px; height: ${HEIGHT}px; overflow: hidden; background: ${PAGE}; font-family: ${FONT}; }
  .top { position: absolute; left: 72px; right: 72px; top: 58px; }
  .row { display: flex; justify-content: space-between; align-items: center; font-size: 20px; font-weight: 700; letter-spacing: 4px; }
  .eyebrow { color: ${GREEN}; }
  .eyebrow::before { content: ''; display: inline-block; width: 44px; height: 3px; margin-right: 16px; vertical-align: middle; background: ${GREEN}; }
  .address { color: ${MUTED}; letter-spacing: 1px; }
  h1 { margin: 26px 0 0; font-size: 70px; line-height: 1.1; font-weight: 800; letter-spacing: -2.5px; color: ${INK}; }
  h1 em { font-style: normal; color: ${GREEN}; }
  .banner { position: absolute; left: 0; bottom: 0; width: ${WIDTH}px; height: ${bannerHeight}px; }
  .banner svg { display: block; width: 100%; height: 100%; }
</style>
<div class="top">
  <div class="row"><span class="eyebrow">OPEN-SOURCE PACKAGES</span><span class="address">rootnative.org</span></div>
  <h1>Strong roots for<br><em>React Native</em> and <em>Expo</em> apps.</h1>
</div>
<div class="banner">${banner}</div>
</html>
`

const chrome = findChrome(process.env.CHROME_PATH)
if (!chrome) {
  throw new Error('No Chrome or Chromium found: install one, or set CHROME_PATH')
}

const work = mkdtempSync(path.join(tmpdir(), 'share-card-'))
try {
  const page = path.join(work, 'card.html')
  writeFileSync(page, html)
  mkdirSync(path.dirname(OUT), { recursive: true })
  rmSync(OUT, { force: true })
  try {
    execFileSync(
      chrome,
      [
        '--headless=new',
        '--disable-gpu',
        '--no-first-run',
        // A profile of its own, so this works while the browser is open.
        `--user-data-dir=${path.join(work, 'profile')}`,
        '--hide-scrollbars',
        '--force-device-scale-factor=1',
        `--window-size=${WIDTH},${HEIGHT}`,
        `--screenshot=${OUT}`,
        pathToFileURL(page).href,
      ],
      { stdio: 'ignore' },
    )
  } catch (error) {
    // Chrome on macOS can write the file and then end with an error code, when
    // its shutdown takes too long. The file is the result, not the code.
    if (!existsSync(OUT)) {
      throw error
    }
  }
} finally {
  rmSync(work, { recursive: true, force: true })
}

console.log(
  `[share-card] ${path.relative(ROOT, OUT)}: ${WIDTH}x${HEIGHT}, ${statSync(OUT).size} bytes`,
)
