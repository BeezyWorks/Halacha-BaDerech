import { panelsFor } from '../panels'

const set = (...w: string[]) => new Set(w)
const shape = (l: ReturnType<typeof panelsFor>) => ({
  right: l.right?.works,
  left: l.left?.works,
  bottom: l.bottom.map((p) => p.works),
})

describe('panelsFor', () => {
  it('fills the right column, then the left, before opening the band', () => {
    expect(shape(panelsFor('yd', set('sifteiKohen'), true))).toEqual({
      right: ['sifteiKohen'],
      left: undefined,
      bottom: [],
    })
    expect(shape(panelsFor('yd', set('tureiZahav'), true))).toEqual({
      right: ['tureiZahav'],
      left: undefined,
      bottom: [],
    })
    expect(shape(panelsFor('yd', set('tureiZahav', 'sifteiKohen'), true))).toEqual({
      right: ['sifteiKohen'],
      left: ['tureiZahav'],
      bottom: [],
    })
  })

  it('splits the band, then adds a third column, then tabs the rest in it', () => {
    const l = panelsFor(
      'oc',
      set('tureiZahav', 'magenAvraham', 'mb', 'baerHetev', 'beurHaGra', 'beerHaGolah'),
      true,
    )
    expect(shape(l)).toEqual({
      right: ['tureiZahav'],
      left: ['magenAvraham'],
      bottom: [['mb'], ['baerHetev'], ['beurHaGra', 'beerHaGolah']],
    })
  })

  it('fills the band first on a narrow screen', () => {
    const l = panelsFor('oc', set('magenAvraham', 'tureiZahav', 'mb', 'baerHetev'), false)
    expect(shape(l)).toEqual({
      right: undefined,
      left: undefined,
      bottom: [['tureiZahav'], ['magenAvraham'], ['mb', 'baerHetev']],
    })
  })

  it('puts a work with no priority after the known ones', () => {
    expect(shape(panelsFor('yd', set('somethingNew', 'sifteiKohen'), true)).left).toEqual([
      'somethingNew',
    ])
  })
})
