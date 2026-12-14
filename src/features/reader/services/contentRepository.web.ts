/**
 * Web: content is JSON written by the ingests into public/content/, served
 * from the same origin by the web export. (Native reads the same files from
 * bundled SQLite databases: contentRepository.ts.)
 */
const cache = new Map<string, Promise<unknown>>()

/** Fetches `/content/<path>` once (failures are not cached, so a retry can succeed). */
export function loadContent<T>(path: string): Promise<T | null> {
  let pending = cache.get(path) as Promise<T | null> | undefined
  if (!pending) {
    pending = fetch(`/content/${path}`)
      .then((res) => (res.ok ? (res.json() as Promise<T>) : null))
      .catch(() => null)
    pending.then((value) => value === null && cache.delete(path))
    cache.set(path, pending)
  }
  return pending
}
