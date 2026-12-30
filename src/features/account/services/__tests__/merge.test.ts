import { asSyncDoc, mergeDocs } from '../merge'
import { bookmark, bookmarks, loc, makeDoc, note } from '../testDocs'

describe('bookmarks', () => {
  it('keeps bookmarks added on either side', () => {
    const merged = mergeDocs(makeDoc(), bookmarks(bookmark(1)), bookmarks(bookmark(2)))
    expect(Object.keys(merged.bookmarks).sort()).toEqual(['oc/1/1', 'oc/2/1'])
  })

  it('drops a bookmark removed on one device', () => {
    const base = bookmarks(bookmark(1))
    expect(mergeDocs(base, makeDoc(), base).bookmarks).toEqual({})
  })

  it('makes one bookmark of the same seif bookmarked on two devices', () => {
    const merged = mergeDocs(
      null,
      bookmarks(bookmark(1, 9, 'mine')),
      bookmarks(bookmark(1, 5, 'theirs')),
    )
    expect(Object.values(merged.bookmarks).map((b) => b.id)).toEqual(['theirs'])
  })
})

describe('notes', () => {
  const notes = (...list: ReturnType<typeof note>[]) =>
    makeDoc({ notes: Object.fromEntries(list.map((n) => [n.id, n])) })

  it('takes the newer edit of a note', () => {
    const merged = mergeDocs(
      notes(note('a', 'old')),
      notes(note('a', 'mine', 5)),
      notes(note('a', 'theirs', 9)),
    )
    expect(merged.notes.a.text).toBe('theirs')
  })

  it('keeps a note edited on one device and deleted on the other', () => {
    const base = notes(note('a', 'old'))
    expect(mergeDocs(base, makeDoc(), notes(note('a', 'new', 5))).notes.a.text).toBe('new')
  })

  it('drops a note deleted on one device and untouched on the other', () => {
    const base = notes(note('a', 'old'))
    expect(mergeDocs(base, base, makeDoc()).notes).toEqual({})
  })
})

describe('history', () => {
  it('keeps the most recent place and merges the recent list newest first', () => {
    const a = { ...loc(1), at: 5 }
    const b = { ...loc(2), at: 9 }
    const c = { ...loc(3), at: 7 }
    const local = makeDoc({ history: { last: a, recent: [a, { ...loc(3), at: 1 }] } })
    const remote = makeDoc({ history: { last: b, recent: [b, c] } })
    const { history } = mergeDocs(local, local, remote)
    expect(history.last).toEqual(b)
    expect(history.recent).toEqual([b, c, a])
  })

  it('keeps one recent place per siman, the latest', () => {
    const early = { ...loc(1), seif: 2, at: 1 }
    const late = { ...loc(1), seif: 7, at: 4 }
    const merged = mergeDocs(
      null,
      makeDoc({ history: { recent: [early] } }),
      makeDoc({ history: { recent: [late] } }),
    )
    expect(merged.history.recent).toEqual([late])
  })

  it('caps the recent list', () => {
    const recent = (from: number) =>
      [0, 1, 2, 3, 4].map((i) => ({ ...loc(from + i), at: from + i }))
    const merged = mergeDocs(
      null,
      makeDoc({ history: { recent: recent(1) } }),
      makeDoc({ history: { recent: recent(10) } }),
    )
    expect(merged.history.recent.map((l) => l.siman)).toEqual([14, 13, 12, 11, 10])
  })
})

describe('settings', () => {
  it('takes the account settings on a first sync, keeping ones only this device has', () => {
    const local = makeDoc({ preferences: { nikud: false, remaInRashi: true } })
    const remote = makeDoc({ preferences: { nikud: true } })
    expect(mergeDocs(null, local, remote).preferences).toEqual({ nikud: true, remaInRashi: true })
  })

  it('keeps this device’s change since the last sync', () => {
    const theme = { matchSystem: true, mode: 'light', light: 'light', dark: 'dark' }
    const base = makeDoc({ preferences: { nikud: true, theme } })
    const local = makeDoc({ preferences: { nikud: false, theme } })
    const remote = makeDoc({ preferences: { nikud: true, theme: { ...theme, dark: 'black' } } })
    expect(mergeDocs(base, local, remote).preferences).toEqual({
      nikud: false,
      theme: { ...theme, dark: 'black' },
    })
  })

  it('merges nosei keilim choices per sefer', () => {
    const base = makeDoc({ enabledWorks: { oc: ['mb'] } })
    const local = makeDoc({ enabledWorks: { oc: ['mb'], yd: ['sifteiKohen'] } })
    const remote = makeDoc({ enabledWorks: { oc: ['mb', 'tureiZahav'] } })
    expect(mergeDocs(base, local, remote).enabledWorks).toEqual({
      oc: ['mb', 'tureiZahav'],
      yd: ['sifteiKohen'],
    })
  })
})

describe('asSyncDoc', () => {
  it('reads a doc with missing or malformed sections', () => {
    const doc = asSyncDoc({ version: 1, bookmarks: { x: { id: 'x' } }, history: { recent: [1] } })
    expect(doc?.bookmarks).toEqual({})
    expect(doc?.history.recent).toEqual([])
    expect(asSyncDoc('nope')).toBeNull()
  })
})
