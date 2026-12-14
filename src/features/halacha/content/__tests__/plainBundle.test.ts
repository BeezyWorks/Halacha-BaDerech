import { buildPlainBundle } from '../bundle'

describe('buildPlainBundle', () => {
  it('lifts the bracketed heading of the first seif into the title', () => {
    const b = buildPlainBundle('ahs-yd', 2, [
      '<b>[דין שחיטת כותי ובו כ"א סעיפים].</b><br>שנו חכמים במשנה',
      'איתא בגמ׳',
    ])
    expect(b.title).toBe('דין שחיטת כותי ובו כ"א סעיפים')
    expect(b.seifim).toEqual([
      { n: 1, text: 'שנו חכמים במשנה' },
      { n: 2, text: 'איתא בגמ׳' },
    ])
    expect(b.commentary).toEqual({})
  })

  it('keeps seif numbers when a seif is empty, and prefers a given title', () => {
    const b = buildPlainBundle('ahs-oc', 1, ['א', '', 'ג'], 'כותרת')
    expect(b.title).toBe('כותרת')
    expect(b.seifim.map((u) => u.n)).toEqual([1, 3])
  })
})
