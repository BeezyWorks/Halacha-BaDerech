import { parseRef } from '../parseRef'

describe('parseRef', () => {
  it('reads a sefer, siman and seif', () => {
    expect(parseRef('או״ח רנג ב')).toEqual({ sefer: 'oc', siman: 253, seif: 2 })
    expect(parseRef('oc 253')).toEqual({ sefer: 'oc', siman: 253, seif: 1 })
    expect(parseRef('מ״ב שכח')).toEqual({ sefer: 'mb', siman: 328, seif: 1 })
    expect(parseRef('ערוה״ש או״ח תה ד')).toEqual({ sefer: 'ahs-oc', siman: 405, seif: 4 })
    expect(parseRef('קיצור עב')).toEqual({ sefer: 'kitzur', siman: 72, seif: 1 })
  })

  it('ignores words and missing simanim', () => {
    expect(parseRef('כירה')).toBeUndefined()
    expect(parseRef('הלכות שבת')).toBeUndefined()
    expect(parseRef('oc 900')).toBeUndefined()
  })
})
