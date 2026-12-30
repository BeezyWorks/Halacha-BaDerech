jest.mock('../services/simanRepository', () => ({ simanRepository: {} }))

import type { SimanBundle } from '../content/types'
import { settledState } from '../hooks/useSiman'

const retry = () => {}

describe('settledState', () => {
  it('offers a retry when a siman the app has text for did not arrive', () => {
    expect(settledState('oc', 1, null, retry)).toEqual({ status: 'error', retry })
  })
  it('says a siman with no open text is missing', () => {
    expect(settledState('ahs-yd', 123, null, retry)).toEqual({ status: 'missing' })
  })
  it('is ready with a bundle', () => {
    const bundle = { sefer: 'oc', siman: 1 } as SimanBundle
    expect(settledState('oc', 1, bundle, retry)).toEqual({ status: 'ready', bundle })
  })
})
