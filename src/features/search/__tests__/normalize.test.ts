import { fromUnitId, hebrewWords, indexForms, shardOf, unitId } from '../normalize'

describe('search normalization', () => {
  it('strips nikud, quotes and final letters', () => {
    expect(hebrewWords('שַׁבָּת קֹדֶשׁ, ש"ע; מ״ב הלכה')).toEqual(['שבת', 'קדש', 'שע', 'מב', 'הלכה'])
    expect(hebrewWords('בְּחֹדֶשׁ')).toEqual(['בחדש'])
    expect(hebrewWords('אם')).toEqual(['אמ'])
  })

  it('indexes words with and without leading clitics', () => {
    expect(indexForms('ובשבת')).toEqual(['ובשבת', 'בשבת', 'שבת'])
    expect(indexForms('בכירה')).toEqual(['בכירה', 'כירה'])
    expect(indexForms('מכירה')).toEqual(['מכירה'])
    expect(indexForms('בשר')).toEqual(['בשר'])
  })

  it('shards by the first two letters and packs unit ids', () => {
    expect(shardOf('כירה')).toBe('kj')
    expect(shardOf('א')).toBe('a')
    expect(fromUnitId(unitId(253, 12))).toEqual({ siman: 253, n: 12 })
  })
})
