import type { Bookmark } from '@/features/bookmarks/types'
import type { LastLocation } from '@/features/history/store/historyStore'
import type { Note } from '@/features/notes/types'

/**
 * The account's `halacha` record: everything this app syncs, as one JSON value.
 * Pure data and pure functions (no React Native), so the rules are testable on
 * their own. The same engine as Limud's: every sync is a **three-way merge**,
 * `base` being the record as this device last agreed with the server, `local`
 * this device now and `remote` the server now; each side's changes since
 * `base` are kept.
 */
export const SYNC_DOC_VERSION = 1

/** Appearance and reading settings that follow you between devices. Every field
 * is optional on read so a doc from an older app still loads; values are checked
 * against the stores' own shapes when applied (`snapshot.ts`). */
export interface SyncedPreferences {
  theme?: unknown
  content?: unknown
  commentaryTypeface?: unknown
  english?: unknown
  nikud?: unknown
  remaInRashi?: unknown
  /** The work each chelek was last read in. */
  workFor?: unknown
}

export interface SyncDoc {
  version: number
  /** Where you were: the Continue card and the recent locations. */
  history: {
    last?: LastLocation
    recent: LastLocation[]
  }
  /** Keyed by location (`oc/1/2`), so bookmarking one seif on two devices is one bookmark. */
  bookmarks: Record<string, Bookmark>
  /** Keyed by note id. */
  notes: Record<string, Note>
  /** Nosei keilim chosen per sefer (and the `english` layer); a sefer missing uses the defaults. */
  enabledWorks: Record<string, string[]>
  preferences: SyncedPreferences
}

export const RECENT_LIMIT = 5

/** JSON with sorted keys, so two equal docs compare equal as strings. */
export function canonical(value: unknown): string {
  return JSON.stringify(value, (_key, v) =>
    v && typeof v === 'object' && !Array.isArray(v)
      ? Object.fromEntries(
          Object.keys(v)
            .sort()
            .map((k) => [k, (v as Record<string, unknown>)[k]]),
        )
      : v,
  )
}

const same = (a: unknown, b: unknown) => canonical(a) === canonical(b)

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

const obj = <T>(v: unknown): Record<string, T> => (isObject(v) ? (v as Record<string, T>) : {})

const isLocation = (v: unknown): v is LastLocation =>
  isObject(v) &&
  typeof v.sefer === 'string' &&
  Number.isInteger(v.siman) &&
  Number.isInteger(v.seif)

/** The server's data as a doc, or null when there is none (or it isn't one). */
export function asSyncDoc(data: unknown): SyncDoc | null {
  if (!isObject(data) || typeof data.version !== 'number') return null
  const history = isObject(data.history) ? data.history : {}
  const enabledWorks: Record<string, string[]> = {}
  for (const [sefer, list] of Object.entries(obj<unknown>(data.enabledWorks)))
    if (Array.isArray(list)) enabledWorks[sefer] = list.filter((w) => typeof w === 'string')
  return {
    version: data.version,
    history: {
      ...(isLocation(history.last) && { last: history.last }),
      recent: Array.isArray(history.recent) ? history.recent.filter(isLocation) : [],
    },
    bookmarks: Object.fromEntries(
      Object.entries(obj<Bookmark>(data.bookmarks)).filter(
        ([, b]) => isObject(b) && typeof b.id === 'string' && isLocation(b.location),
      ),
    ),
    notes: Object.fromEntries(
      Object.entries(obj<Note>(data.notes)).filter(
        ([, n]) =>
          isObject(n) &&
          typeof n.text === 'string' &&
          typeof n.updatedAt === 'number' &&
          isLocation(n.location),
      ),
    ),
    enabledWorks,
    preferences: obj<unknown>(data.preferences),
  }
}

/** Written by a newer app: never overwrite it. */
export const isTooNew = (data: unknown) =>
  isObject(data) && typeof data.version === 'number' && data.version > SYNC_DOC_VERSION

const keysOf = (...maps: Record<string, unknown>[]) => new Set(maps.flatMap((m) => Object.keys(m)))

/**
 * A map of independent entries (bookmarks, notes). An entry on one side only is
 * new there (keep) or was deleted on the other (drop), unless the side that
 * still has it also changed it since base, which beats a delete. Where both
 * have it, `pick` chooses.
 */
function mergeEntries<T>(
  base: Record<string, T>,
  local: Record<string, T>,
  remote: Record<string, T>,
  pick: (local: T, remote: T) => T,
): Record<string, T> {
  const out: Record<string, T> = {}
  for (const key of keysOf(local, remote)) {
    const l = local[key]
    const r = remote[key]
    const b = base[key]
    if (l !== undefined && r !== undefined) out[key] = pick(l, r)
    else {
      const kept = (l ?? r) as T
      if (b === undefined || !same(kept, b)) out[key] = kept
    }
  }
  return out
}

/** Per key: this device's change since base wins, else the account's. */
function mergeScalars<T extends Record<string, unknown>>(
  base: T | undefined,
  local: T,
  remote: T,
): T {
  const out: Record<string, unknown> = { ...remote }
  for (const key of keysOf(local, remote)) {
    const l = local[key]
    const r = remote[key]
    const b = base?.[key]
    // Never synced before: the account's setting follows you here, and a
    // setting only this device has is kept.
    const changedHere = base ? !same(l, b) : r === undefined
    const value = changedHere ? l : r
    if (value === undefined) delete out[key]
    else out[key] = value
  }
  return out as T
}

/** The most recent place wins; the recent list is both sides' places, one per siman (as
 * the history store keeps them), newest first. */
function mergeHistory(local: SyncDoc['history'], remote: SyncDoc['history']): SyncDoc['history'] {
  const last =
    (remote.last?.at ?? 0) > (local.last?.at ?? 0) ? remote.last : (local.last ?? remote.last)
  const byKey = new Map<string, LastLocation>()
  for (const l of [...local.recent, ...remote.recent]) {
    const key = `${l.sefer}/${l.siman}`
    const seen = byKey.get(key)
    if (!seen || (l.at ?? 0) > (seen.at ?? 0)) byKey.set(key, l)
  }
  // A stable sort: entries from before places were timed keep this device's order.
  const recent = [...byKey.values()]
    .sort((a, b) => (b.at ?? 0) - (a.at ?? 0))
    .slice(0, RECENT_LIMIT)
  return { ...(last && { last }), recent }
}

/** The merged record. `base` null means this device has never synced with this
 * account: everything on both sides is kept. */
export function mergeDocs(base: SyncDoc | null, local: SyncDoc, remote: SyncDoc | null): SyncDoc {
  if (!remote) return local
  return {
    version: SYNC_DOC_VERSION,
    history: mergeHistory(local.history, remote.history),
    bookmarks: mergeEntries(base?.bookmarks ?? {}, local.bookmarks, remote.bookmarks, (l, r) =>
      r.createdAt < l.createdAt ? r : l,
    ),
    notes: mergeEntries(base?.notes ?? {}, local.notes, remote.notes, (l, r) =>
      r.updatedAt > l.updatedAt ? r : l,
    ),
    enabledWorks: mergeScalars(base?.enabledWorks, local.enabledWorks, remote.enabledWorks),
    preferences: mergeScalars(
      base?.preferences as Record<string, unknown> | undefined,
      local.preferences as Record<string, unknown>,
      remote.preferences as Record<string, unknown>,
    ),
  }
}
