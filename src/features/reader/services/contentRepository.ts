import { importDatabaseFromAssetAsync, openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite'
import { strFromU8, unzlibSync } from 'fflate'

import { dbAssets } from './dbAssets'

/**
 * Native: everything works offline. Each sefer's files (siman bundles, index,
 * search shards) are one SQLite database bundled in the app
 * (scripts/pack-native.mjs), copied out of the bundle once per content
 * version and read from there; rows are zlib-compressed JSON keyed by the
 * same paths the web fetches from /content (contentRepository.web.ts).
 */
const dbs = new Map<string, Promise<SQLiteDatabase>>()
const cache = new Map<string, Promise<unknown>>()

/** The database a path lives in: "oc/253.json" → oc, "search/oc/kj.json" → oc, "sources.json" → common. */
export function dbFor(path: string): string {
  const parts = path.split('/')
  if (parts.length === 1) return 'common'
  return parts[0] === 'search' ? parts[1] : parts[0]
}

function openDb(name: string): Promise<SQLiteDatabase> {
  let p = dbs.get(name)
  if (!p) {
    p = (async () => {
      const entry = dbAssets[name]
      if (!entry) throw new Error(`No content for ${name}`)
      const file = `${name}-${entry.version}.db`
      await importDatabaseFromAssetAsync(file, { assetId: entry.asset })
      return openDatabaseAsync(file)
    })()
    p.catch(() => dbs.delete(name))
    dbs.set(name, p)
  }
  return p
}

/** Reads `<path>` from its bundled database once; null when it isn't there. */
export function loadContent<T>(path: string): Promise<T | null> {
  let pending = cache.get(path) as Promise<T | null> | undefined
  if (!pending) {
    pending = openDb(dbFor(path))
      .then((db) =>
        db.getFirstAsync<{ data: Uint8Array }>('SELECT data FROM file WHERE path = ?', path),
      )
      .then((row) => (row ? (JSON.parse(strFromU8(unzlibSync(row.data))) as T) : null))
      .catch(() => null)
    pending.then((value) => value === null && cache.delete(path))
    cache.set(path, pending)
  }
  return pending
}
