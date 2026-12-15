import { AccountApiError, type DataRecord, RevisionConflictError } from './api'
import { asSyncDoc, canonical, isTooNew, mergeDocs, type SyncDoc } from './merge'

/**
 * Keeps this device's learning data and the account's `halacha` record in
 * step. Every exchange is a three-way merge (see `merge.ts`) against `base`,
 * the record as last agreed, so nothing either side did is lost. Writes carry
 * `baseRevision`; a stale one comes back as a 409 with the server's record,
 * which is merged in and retried.
 *
 * Everything is injected so the rules can be tested without a network or
 * React Native.
 */

export type SyncState = 'idle' | 'syncing' | 'synced' | 'offline' | 'paused'

/** Survives restarts and sign-out, per account. */
export interface SyncMeta {
  revision: number
  /** The record as of `revision`; null before the first successful sync. */
  base: SyncDoc | null
}

export interface SyncDeps {
  api: {
    getData(): Promise<DataRecord>
    putData(data: unknown, baseRevision: number): Promise<DataRecord>
  }
  readLocal: () => SyncDoc
  /** Replaces the local data. Called with change tracking suppressed. */
  applyLocal: (doc: SyncDoc) => void
  /** Listens for local changes; returns an unsubscribe. */
  subscribe: (listener: () => void) => () => void
  loadMeta: (userId: string) => Promise<SyncMeta | null>
  saveMeta: (userId: string, meta: SyncMeta | null) => Promise<void>
  onState: (state: SyncState) => void
  /** The server rejected the session. */
  onSignedOut?: () => void
  debounceMs?: number
  maxConflictRetries?: number
  setTimer?: (fn: () => void, ms: number) => unknown
  clearTimer?: (handle: unknown) => void
}

export function createSyncEngine(deps: SyncDeps) {
  const {
    api,
    readLocal,
    applyLocal,
    subscribe,
    loadMeta,
    saveMeta,
    onState,
    debounceMs = 2000,
    maxConflictRetries = 3,
    setTimer = (fn, ms) => setTimeout(fn, ms),
    clearTimer = (h) => clearTimeout(h as ReturnType<typeof setTimeout>),
  } = deps

  let userId: string | null = null
  let meta: SyncMeta = { revision: 0, base: null }
  let unsubscribe: (() => void) | null = null
  let timer: unknown = null
  let applying = false
  let paused = false
  // Serialises exchanges so they never interleave.
  let chain: Promise<unknown> = Promise.resolve()

  const queue = (job: () => Promise<void>): Promise<void> => {
    const run = chain.then(job, job)
    chain = run.catch(() => undefined)
    return run
  }

  const cancelTimer = () => {
    if (timer !== null) clearTimer(timer)
    timer = null
  }

  const handleError = (error: unknown) => {
    if (error instanceof AccountApiError && error.status === 401) {
      deps.onSignedOut?.()
      return
    }
    // Offline or a server hiccup: the next change or foreground retries.
    onState('offline')
  }

  /**
   * Merges against `record` (the server's, or our last-known copy when
   * pushing without a read first), writes if the server is behind, then
   * applies the result here.
   */
  const reconcile = async (start: DataRecord) => {
    const owner = userId
    let record = start
    for (let attempt = 0; ; attempt++) {
      if (isTooNew(record.data)) {
        paused = true
        cancelTimer()
        onState('paused')
        return
      }
      const remote = record.revision > 0 ? asSyncDoc(record.data) : null
      const local = readLocal()
      const merged = mergeDocs(meta.base, local, remote)
      let revision = record.revision
      if (!remote || canonical(merged) !== canonical(remote)) {
        try {
          revision = (await api.putData(merged, record.revision)).revision
        } catch (error) {
          if (error instanceof RevisionConflictError && attempt < maxConflictRetries) {
            record = error.record
            continue
          }
          throw error
        }
      }
      if (owner !== userId) return // signed out meanwhile
      // Changes made while the request was in flight are merged in (with
      // what we read as their base) and pushed on the next round.
      const now = readLocal()
      const next = canonical(now) === canonical(local) ? merged : mergeDocs(local, now, merged)
      if (canonical(next) !== canonical(now)) {
        applying = true
        try {
          applyLocal(next)
        } finally {
          applying = false
        }
      }
      meta = { revision, base: merged }
      await saveMeta(owner as string, meta)
      if (canonical(next) !== canonical(merged)) schedulePush()
      else onState('synced')
      return
    }
  }

  const pull = async () => {
    if (!userId || paused) return
    onState('syncing')
    try {
      await reconcile(await api.getData())
    } catch (error) {
      handleError(error)
    }
  }

  const push = async () => {
    if (!userId || paused) return
    // Never synced: read first, so nothing on the server is assumed.
    if (!meta.base) return pull()
    onState('syncing')
    try {
      await reconcile({
        namespace: '',
        revision: meta.revision,
        updatedAt: null,
        data: meta.base,
      })
    } catch (error) {
      handleError(error)
    }
  }

  function schedulePush() {
    cancelTimer()
    if (!userId || paused) return
    timer = setTimer(() => {
      timer = null
      queue(push).catch(() => undefined)
    }, debounceMs)
  }

  const onLocalChange = () => {
    if (applying || !userId || paused) return
    // Device-only changes (the nav rail) don't count.
    if (meta.base && canonical(readLocal()) === canonical(meta.base)) return
    onState('syncing')
    schedulePush()
  }

  return {
    /** After a sign-in or a restored session. */
    async start(id: string): Promise<void> {
      userId = id
      paused = false
      meta = (await deps.loadMeta(id)) ?? { revision: 0, base: null }
      unsubscribe?.()
      unsubscribe = subscribe(onLocalChange)
      await queue(pull)
    },

    /** The app is visible again. */
    pull: () => queue(pull),

    /** Push now instead of waiting out the debounce. */
    flush: () => {
      cancelTimer()
      return queue(push)
    },

    /** Stops syncing. `forget` also drops this account's merge base (the
     * account is gone); otherwise it is kept for the next sign-in. */
    async stop(forget = false) {
      const id = userId
      userId = null
      paused = false
      cancelTimer()
      unsubscribe?.()
      unsubscribe = null
      if (forget && id) await saveMeta(id, null)
      meta = { revision: 0, base: null }
      onState('idle')
    },

    /** For tests and diagnostics. */
    getMeta: () => meta,
  }
}

export type SyncEngine = ReturnType<typeof createSyncEngine>
