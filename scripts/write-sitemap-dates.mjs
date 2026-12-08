/**
 * Writes a `<lastmod>` date on each page of the sitemap of the static export.
 * Runs after `rootnative-seo dist`, which writes the sitemap with no dates.
 *
 * The date is that of the last commit that changed what a visitor reads: the
 * routes, the components, the data, the showcase entries and the public
 * files. A commit that changes only a workflow, a script or the README moves
 * no date. A search engine trusts `lastmod` only while it is true, so a date
 * that moves on each deploy is worse than no date.
 *
 * The two pages share their header, their footer and their data, so they share
 * one date.
 *
 * It needs the history of the repository: a checkout with `fetch-depth: 0` in
 * CI. In a shallow clone git can't see the last change, so this leaves the
 * sitemap with no dates and says so. The export doesn't fail.
 *
 * Usage: `node scripts/write-sitemap-dates.mjs [exportDir]`. The default is
 * `dist`.
 */
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const file = resolve(ROOT, process.argv[2] ?? 'dist', 'sitemap.xml')

/** What a page is made of. */
const CONTENT = ['app', 'components', 'lib', 'showcase', 'public']

const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).trim()

if (!existsSync(file)) {
  console.error(`[sitemap-dates] ${file} not found: run \`rootnative-seo dist\` first.`)
  process.exit(1)
}

let date = ''
try {
  if (git('rev-parse', '--is-shallow-repository') === 'true') {
    console.warn('[sitemap-dates] a shallow clone has no history: the sitemap gets no dates')
  } else {
    date = git('log', '-1', '--format=%cI', '--', ...CONTENT)
  }
} catch {
  console.warn('[sitemap-dates] git gave no date: the sitemap gets no dates')
}

if (date) {
  const xml = readFileSync(file, 'utf8')
  const dated = xml
    .replace(/\s*<lastmod>[^<]*<\/lastmod>/g, '')
    .replace(/(<loc>[^<]*<\/loc>)/g, `$1\n    <lastmod>${date}</lastmod>`)
  writeFileSync(file, dated)
  console.log(`[sitemap-dates] ${date} → ${file}`)
}
