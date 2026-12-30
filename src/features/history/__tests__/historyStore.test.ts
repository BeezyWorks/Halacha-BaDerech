jest.mock('@/lib/storage/zustandStorage', () => ({
  zustandStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
}))

import { RECENT_LOCATIONS_LIMIT, useHistoryStore } from '../store/historyStore'

const open = (siman: number) =>
  useHistoryStore.getState().setLastLocation({ sefer: 'oc', siman, seif: 1 })

beforeEach(() => useHistoryStore.setState({ lastLocation: null, recentLocations: [] }))

describe('recent locations', () => {
  it('puts the newest first and caps the list', () => {
    for (let siman = 1; siman <= RECENT_LOCATIONS_LIMIT + 2; siman++) open(siman)
    const { recentLocations } = useHistoryStore.getState()
    expect(recentLocations).toHaveLength(RECENT_LOCATIONS_LIMIT)
    expect(recentLocations[0]).toMatchObject({ siman: RECENT_LOCATIONS_LIMIT + 2 })
  })

  it('moves a revisited location to the front instead of duplicating it', () => {
    open(1)
    open(2)
    open(1)
    // Each place carries when it was opened, so sync can keep the newest.
    expect(useHistoryStore.getState().recentLocations).toEqual([
      { sefer: 'oc', siman: 1, seif: 1, at: expect.any(Number) },
      { sefer: 'oc', siman: 2, seif: 1, at: expect.any(Number) },
    ])
  })

  it('keeps one place per siman: the seif last read', () => {
    open(1)
    for (const seif of [1, 2, 3])
      useHistoryStore.getState().setLastLocation({ sefer: 'oc', siman: 2, seif })
    const { recentLocations } = useHistoryStore.getState()
    expect(recentLocations.map((l) => [l.siman, l.seif])).toEqual([
      [2, 3],
      [1, 1],
    ])
  })
})
