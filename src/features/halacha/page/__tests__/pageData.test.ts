import type { SimanBundle } from '../../content/types'
import { mbComment, mergePage } from '../pageData'

const sa: SimanBundle = {
  sefer: 'oc',
  siman: 1,
  seifim: [{ n: 1, text: 'יתגבר כארי לעמוד', anchors: [{ at: 0, work: 'tureiZahav', sk: 1 }] }],
  commentary: { tureiZahav: [{ seif: 1, sk: 1, label: 'א', text: 'x' }] },
}
const mb: SimanBundle = {
  sefer: 'mb',
  siman: 1,
  base: [{ n: 1, text: 'יתגבר כארי לעמוד', anchors: [{ at: 7, end: 11, work: 'mb', sk: 1 }] }],
  seifim: [{ n: 1, saSeif: 1, dh: 'כארי', text: 'כארי – כי לכך נברא' }],
  commentary: { biurHalacha: [{ seif: 1, sk: 1, label: 'א', dh: 'לעמוד', text: 'y' }] },
}

describe('mergePage', () => {
  it('adds the MB and Biur Halacha as works on the Shulchan Aruch text', () => {
    const p = mergePage(sa, mb)
    expect(p.units[0].anchors?.map((a) => a.work)).toEqual(['tureiZahav', 'mb'])
    expect(Object.keys(p.comments).sort()).toEqual(['biurHalacha', 'mb', 'tureiZahav'])
    expect(p.comments.mb[0]).toEqual({
      seif: 1,
      sk: 1,
      label: 'א',
      dh: 'כארי',
      text: 'כי לכך נברא',
    })
  })

  it('is the Shulchan Aruch alone without an MB bundle', () => {
    expect(mergePage(sa).comments).toBe(sa.commentary)
  })

  it('keeps unnumbered MB text without a label', () => {
    expect(mbComment({ n: 0, saSeif: 2, text: 'הקדמה' }).label).toBe('')
  })
})
