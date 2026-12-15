import { panelsFor } from '../panels'

const set = (...w: string[]) => new Set(w)

describe('panelsFor', () => {
  it('gives each work its home, and closes empty panels', () => {
    const l = panelsFor('oc', set('magenAvraham', 'tureiZahav', 'mb', 'baerHetev'), true)
    expect(l.right?.works).toEqual(['tureiZahav'])
    expect(l.left?.works).toEqual(['magenAvraham'])
    expect(l.bottom.map((p) => p.works)).toEqual([['mb'], ['baerHetev']])
  })

  it('keeps a work in its panel when others are toggled', () => {
    const a = panelsFor('oc', set('baerHetev', 'shaareiTeshuvah', 'beurHaGra'), true)
    const b = panelsFor('oc', set('mb', 'baerHetev', 'shaareiTeshuvah', 'beurHaGra'), true)
    expect(a.bottom.find((p) => p.works.includes('baerHetev'))?.id).toBe('bottom1')
    expect(b.bottom.find((p) => p.works.includes('baerHetev'))?.id).toBe('bottom1')
    expect(a.right).toBeUndefined()
  })

  it('moves the flanks into the band on a narrow screen, at most three columns', () => {
    const l = panelsFor('oc', set('magenAvraham', 'tureiZahav', 'mb', 'baerHetev'), false)
    expect(l.right).toBeUndefined()
    expect(l.bottom.map((p) => p.works)).toEqual([['tureiZahav'], ['magenAvraham'], ['mb', 'baerHetev']])
  })

  it('puts a work with no home in the last column', () => {
    const l = panelsFor('yd', set('sifteiKohen', 'somethingNew'), true)
    expect(l.bottom.map((p) => p.works)).toEqual([['somethingNew']])
  })
})
