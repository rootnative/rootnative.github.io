#!/usr/bin/env node
// Writes lib/npm-versions.json: the latest npm version of each package in
// `LIBRARIES`. `export:web` runs it first, so the static HTML carries the
// status and version pills. A crawler that runs no JavaScript sees them too.
//
//   node scripts/sync-versions.mjs
//
// The package names come from `npmPackage` in lib/libraries.ts. Node cannot
// import that file, because its imports have no file extension.
//
// When the registry does not answer for a package, the script keeps the old
// version and prints a warning. A registry outage must not stop a deploy.

import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SOURCE = path.join(ROOT, 'lib', 'libraries.ts')
const OUTPUT = path.join(ROOT, 'lib', 'npm-versions.json')

const packages = [...readFileSync(SOURCE, 'utf8').matchAll(/npmPackage: '([^']+)'/g)].map(
  (match) => match[1],
)
if (packages.length === 0) {
  throw new Error(`No npmPackage found in ${path.relative(ROOT, SOURCE)}`)
}

function readSnapshot() {
  try {
    return JSON.parse(readFileSync(OUTPUT, 'utf8'))
  } catch {
    return {}
  }
}

async function latestVersion(npmPackage) {
  const response = await fetch(`https://registry.npmjs.org/${npmPackage}/latest`)
  if (!response.ok) {
    throw new Error(`the registry answered ${response.status}`)
  }
  const { version } = await response.json()
  if (typeof version !== 'string') {
    throw new Error('the registry answer has no version')
  }
  return version
}

const previous = readSnapshot()
const entries = await Promise.all(
  packages.map(async (npmPackage) => {
    try {
      return [npmPackage, await latestVersion(npmPackage)]
    } catch (error) {
      const kept = previous[npmPackage]
      console.warn(
        `warning: ${npmPackage}: ${error.message}; ${kept ? `kept ${kept}` : 'no version'}`,
      )
      return kept ? [npmPackage, kept] : null
    }
  }),
)

const snapshot = Object.fromEntries(entries.filter(Boolean))
writeFileSync(OUTPUT, `${JSON.stringify(snapshot, null, 2)}\n`)
for (const [npmPackage, version] of Object.entries(snapshot)) {
  console.log(`  ${npmPackage.padEnd(26)} ${version}`)
}
