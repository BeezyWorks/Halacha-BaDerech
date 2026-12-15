import { englishText, pickEnglish } from '../english'

describe('englishText', () => {
  it('drops footnotes and tags and decodes entities', () => {
    expect(
      englishText(
        'One <b>should</b> rise<sup class="footnote-marker">1</sup><i class="footnote">a note</i> &amp; pray.<br>Then',
      ),
    ).toBe('One should rise & pray. Then')
    expect(englishText(undefined)).toBe('')
  })
})

describe('pickEnglish', () => {
  it('prefers published translations, fills gaps from others, ignores unlicensed and non-English', () => {
    const picked = pickEnglish([
      {
        versionTitle: 'Sefaria Community Translation',
        license: 'CC0',
        actualLanguage: 'en',
        text: ['c1', 'c2', 'c3'],
      },
      { versionTitle: 'Published', license: 'CC-BY', actualLanguage: 'en', text: ['p1', '', 'p3'] },
      {
        versionTitle: 'Someone',
        license: 'unknown',
        actualLanguage: 'en',
        text: ['x', 'x', 'x', 'x'],
      },
      { versionTitle: 'French', license: 'CC0', actualLanguage: 'fr', text: ['f', 'f', 'f', 'f'] },
    ])
    expect([...picked.entries()]).toEqual([
      [0, { text: 'p1', version: 'Published' }],
      [2, { text: 'p3', version: 'Published' }],
      [1, { text: 'c2', version: 'Sefaria Community Translation' }],
    ])
  })
})
