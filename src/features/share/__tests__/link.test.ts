import { seifPath, seifUrl, shareMessage } from '../link'

describe('share links', () => {
  it('leaves out seif 1, as simanHref does', () => {
    expect(seifPath({ sefer: 'oc', siman: 328, seif: 1 })).toBe('/oc/328')
    expect(seifPath({ sefer: 'oc', siman: 328, seif: 2 })).toBe('/oc/328?seif=2')
  })

  it('builds the full url on the given origin', () => {
    expect(seifUrl({ sefer: 'ahs-yd', siman: 5, seif: 3 }, 'https://example.org')).toBe(
      'https://example.org/ahs-yd/5?seif=3',
    )
  })

  it('puts the Hebrew name above the link', () => {
    expect(shareMessage({ sefer: 'oc', siman: 1, seif: 2 }, 'https://x/oc/1?seif=2')).toBe(
      'או״ח סימן א סעיף ב\nhttps://x/oc/1?seif=2',
    )
  })
})
