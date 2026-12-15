import {
  chelekOf,
  hilchosAt,
  kitzurFor,
  openSefer,
  seferFor,
  workOf,
  worksWithSiman,
} from '../works'

describe('works', () => {
  it('maps sefarim to chelakim and works and back', () => {
    expect(chelekOf('mb')).toBe('oc')
    expect(chelekOf('ahs-yd')).toBe('yd')
    expect(chelekOf('kitzur')).toBe('kitzur')
    expect(workOf('ahs-oc')).toBe('ahs')
    expect(seferFor('oc', 'mb')).toBe('mb')
    expect(seferFor('cm', 'ahs')).toBe('ahs-cm')
  })

  it('opens the remembered work only where it has the siman', () => {
    expect(openSefer('oc', 'mb', 253)).toBe('mb')
    expect(openSefer('yd', 'ahs', 130)).toBe('yd') // a copyright gap in the Aruch HaShulchan
    expect(openSefer('yd', 'ahs', 2)).toBe('ahs-yd')
    expect(worksWithSiman('eh', 70)).toEqual(['sa'])
    expect(worksWithSiman('oc', 1)).toEqual(['sa', 'mb', 'ahs'])
  })

  it('finds hilchos and Kitzur links', () => {
    expect(hilchosAt('oc', 253)?.title).toBe('הלכות שבת')
    expect(kitzurFor('oc', 'הלכות שבת')).toEqual([
      [72, 93],
      [96, 96],
    ])
  })
})
