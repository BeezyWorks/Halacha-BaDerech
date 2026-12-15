import { type DataRecord, RevisionConflictError } from '../api'
import type { SyncDoc } from '../merge'
import { bookmark, bookmarks } from '../testDocs'

/** A doc bookmarking these simanim of Orach Chaim. */
const doc = (...simanim: number[]) => bookmarks(...simanim.map((n) => bookmark(n)))
const marked = (d: unknown) => Object.keys((d as SyncDoc).bookmarks).sort()
import { createSyncEngine, type SyncMeta, type SyncState } from '../sync'

function setup(server: DataRecord, local: SyncDoc, savedMeta: SyncMeta | null = null) {
  const state = { server, local, meta: savedMeta, states: [] as SyncState[], puts: 0 }
  let listener = () => {}
  let pending: (() => void) | null = null
  const engine = createSyncEngine({
    api: {
      getData: async () => state.server,
      putData: async (data, baseRevision) => {
        state.puts++
        if (baseRevision !== state.server.revision) throw new RevisionConflictError(state.server)
        state.server = { ...state.server, revision: state.server.revision + 1, data }
        return state.server
      },
    },
    readLocal: () => state.local,
    applyLocal: (d) => {
      state.local = d
    },
    subscribe: (fn) => {
      listener = fn
      return () => {}
    },
    loadMeta: async () => state.meta,
    saveMeta: async (_id, m) => {
      state.meta = m
    },
    onState: (s) => state.states.push(s),
    setTimer: (fn) => {
      pending = fn
      return 1
    },
    clearTimer: () => {
      pending = null
    },
  })
  const change = (d: SyncDoc) => {
    state.local = d
    listener()
  }
  const fire = async () => {
    const fn = pending
    pending = null
    fn?.()
    await engine.flush()
  }
  return { engine, state, change, fire }
}

const empty: DataRecord = { namespace: 'halacha', revision: 0, updatedAt: null, data: null }

describe('sync engine', () => {
  it('uploads this device on first sign-in to an empty account', async () => {
    const { engine, state } = setup(empty, doc(1))
    await engine.start('u')
    expect(state.server.revision).toBe(1)
    expect(marked(state.server.data)).toEqual(['oc/1/1'])
    expect(state.meta?.revision).toBe(1)
    expect(state.states.at(-1)).toBe('synced')
  })

  it('merges an existing account into this device', async () => {
    const server = { ...empty, revision: 4, data: doc(2) }
    const { engine, state } = setup(server, doc(1))
    await engine.start('u')
    expect(marked(state.local)).toEqual(['oc/1/1', 'oc/2/1'])
    expect(state.server.revision).toBe(5)
  })

  it('does not rewrite the account on re-sign-in with a kept base', async () => {
    const shared = doc(1)
    const server = { ...empty, revision: 2, data: shared }
    const { engine, state } = setup(server, shared, { revision: 2, base: shared })
    await engine.start('u')
    expect(state.puts).toBe(0)
    expect(marked(state.local)).toEqual(['oc/1/1'])
  })

  it('pushes a local change and merges over a conflicting write', async () => {
    const { engine, state, change, fire } = setup(empty, doc())
    await engine.start('u')
    // Another device writes meanwhile.
    state.server = { ...state.server, revision: 7, data: doc(2) }
    change(doc(1))
    await fire()
    expect(marked(state.server.data)).toEqual(['oc/1/1', 'oc/2/1'])
    expect(marked(state.local)).toEqual(['oc/1/1', 'oc/2/1'])
    expect(state.server.revision).toBe(8)
  })

  it('pauses rather than overwrite data from a newer app', async () => {
    const server = { ...empty, revision: 3, data: { ...doc(), version: 99 } }
    const { engine, state } = setup(server, doc(1))
    await engine.start('u')
    expect(state.puts).toBe(0)
    expect(state.states.at(-1)).toBe('paused')
  })
})
