jest.mock('expo-sqlite', () => ({}))
jest.mock('../dbAssets', () => ({ dbAssets: {} }))

import { dbFor } from '../contentRepository'

describe('dbFor', () => {
  it('finds the bundled database a content path lives in', () => {
    expect(dbFor('oc/253.json')).toBe('oc')
    expect(dbFor('ahs-oc/index.json')).toBe('ahs-oc')
    expect(dbFor('search/mb/kj.json')).toBe('mb')
    expect(dbFor('sources.json')).toBe('common')
  })
})
