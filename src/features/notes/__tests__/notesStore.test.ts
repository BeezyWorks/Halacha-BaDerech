jest.mock('@/lib/storage/zustandStorage', () => ({
  zustandStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
}))

import { seifNoteOf, useNotesStore } from '../store/notesStore'

const loc = { sefer: 'oc' as const, siman: 451, seif: 3 }
const other = { ...loc, seif: 4 }

beforeEach(() => useNotesStore.setState({ notes: [] }))

describe('a seif note', () => {
  it('is written, edited and removed through setSeifNote', () => {
    const { setSeifNote } = useNotesStore.getState()
    setSeifNote(loc, '  first ')
    expect(useNotesStore.getState().notes.map((n) => n.text)).toEqual(['first'])
    const id = useNotesStore.getState().notes[0].id
    setSeifNote(loc, 'edited')
    expect(useNotesStore.getState().notes).toMatchObject([{ id, text: 'edited' }])
    setSeifNote(loc, '   ')
    expect(useNotesStore.getState().notes).toHaveLength(0)
  })

  it('clearing a seif with no note changes nothing', () => {
    const before = useNotesStore.getState().notes
    useNotesStore.getState().setSeifNote(loc, '')
    expect(useNotesStore.getState().notes).toBe(before)
  })

  it('is the most recently edited of several, and leaves other seifim alone', () => {
    useNotesStore.setState({
      notes: [
        { id: 'a', location: loc, text: 'old', createdAt: 1, updatedAt: 1 },
        { id: 'b', location: loc, text: 'new', createdAt: 2, updatedAt: 5 },
        { id: 'c', location: other, text: 'there', createdAt: 3, updatedAt: 9 },
      ],
    })
    expect(seifNoteOf(useNotesStore.getState().notes, loc)?.id).toBe('b')
    useNotesStore.getState().setSeifNote(loc, '')
    expect(useNotesStore.getState().notes.map((n) => n.id)).toEqual(['a', 'c'])
  })
})
