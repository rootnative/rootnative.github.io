import { useEffect, useState } from 'react'

import snapshot from './npm-versions.json'

/**
 * The versions at export time, from `scripts/sync-versions.mjs`. The first
 * render reads them, so the static HTML carries the pills and the client
 * hydrates on the same values.
 */
const SNAPSHOT: Readonly<Record<string, string>> = snapshot

/** Live answers. Each package goes to the registry once per page load. */
const cache = new Map<string, string>()
const requests = new Map<string, Promise<void>>()

interface NpmVersion {
  version: string | undefined
  /** False only while a fetch is pending for a package with no known version. */
  ready: boolean
}

function known(npmPackage: string | undefined): NpmVersion {
  if (!npmPackage) {
    return { version: undefined, ready: true }
  }
  const version = cache.get(npmPackage) ?? SNAPSHOT[npmPackage]
  return { version, ready: version !== undefined }
}

function fetchLatest(npmPackage: string): Promise<void> {
  let request = requests.get(npmPackage)
  if (!request) {
    request = fetch(`https://registry.npmjs.org/${npmPackage}/latest`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { version?: string } | null) => {
        if (data?.version) {
          cache.set(npmPackage, data.version)
        }
      })
      .catch(() => {})
    requests.set(npmPackage, request)
  }
  return request
}

/**
 * The latest published version of an npm package. It starts from the export
 * snapshot, then asks the registry, so a release shows without a redeploy.
 * `ready` is true once the version is known or the request settles, whether
 * the package resolved, is unpublished, or the request failed.
 */
export function useNpmVersion(npmPackage?: string): NpmVersion {
  const [state, setState] = useState(() => known(npmPackage))

  useEffect(() => {
    // Returns the previous state when nothing changed, so React skips the render.
    const update = (next: NpmVersion) =>
      setState((prev) => (prev.version === next.version && prev.ready === next.ready ? prev : next))
    // The `useState` initialiser covers the first mount. This write is for a
    // LATER `npmPackage` change, so the card does not keep the old package's pills.
    update(known(npmPackage))
    if (!npmPackage) {
      return
    }

    let cancelled = false
    fetchLatest(npmPackage).then(() => {
      if (!cancelled) {
        update({ ...known(npmPackage), ready: true })
      }
    })
    return () => {
      cancelled = true
    }
  }, [npmPackage])

  return state
}
