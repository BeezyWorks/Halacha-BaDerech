import { searchHilchos } from '../topics'

const titles = (q: string) => searchHilchos(q).map((x) => `${x.chelek}:${x.h.title}`)

describe('searchHilchos', () => {
  it('finds sections by transliteration, across spellings', () => {
    expect(titles('schita')).toEqual(['yd:הלכות שחיטה'])
    expect(titles('shechitah')[0]).toBe('yd:הלכות שחיטה')
    expect(titles('nida')).toEqual(expect.arrayContaining(['yd:הלכות נדה', 'kitzur:נדה וטבילה']))
    expect(titles('niddah').slice(0, 2)).toEqual(titles('nida').slice(0, 2))
    expect(titles('shabbos')).toEqual(['oc:הלכות שבת', 'kitzur:שבת'])
    expect(titles('Shabbat')).toEqual(titles('shabbos'))
  })

  it('puts whole-word matches before prefixes', () => {
    const dam = titles('dam')
    expect(dam[0]).toBe('yd:הלכות דם')
    expect(dam).not.toContain('oc:הלכות הנהגת האדם בבוקר')
  })

  it('matches English phrases word by word', () => {
    expect(titles('meat and milk')).toEqual(['yd:הלכות בשר בחלב'])
    expect(titles('shatnez')).toEqual(['yd:הלכות כלאי בגדים'])
  })

  it('keeps forbidden fats apart from the milk of non-Jews', () => {
    expect(titles('chelev')).toEqual(['yd:הלכות חלב'])
  })

  it('still matches Hebrew titles, and Hebrew alternate spellings', () => {
    expect(titles('ציצית')).toEqual(['oc:הלכות ציצית', 'kitzur:ציצית, תפילין ומזוזה'])
    expect(titles('נידה')).toContain('yd:הלכות נדה')
  })

  it('needs two characters', () => {
    expect(searchHilchos('d')).toEqual([])
  })
})

describe('searchHilchos ranking', () => {
  it('puts the spelling typed before a folded look-alike', () => {
    expect(titles('mourning')[0]).toBe('yd:הלכות קריעה')
    expect(titles('mourning').indexOf('oc:הלכות הנהגת האדם בבוקר')).toBeGreaterThan(
      titles('mourning').indexOf('kitzur:אבילות'),
    )
  })
})
