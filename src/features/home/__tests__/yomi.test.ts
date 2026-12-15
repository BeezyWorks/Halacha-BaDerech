import { formatRange, parsePoint, splitAhsRange, yomiFor } from '../yomi'

describe('yomi', () => {
  it('parses and formats ranges', () => {
    expect(parsePoint('451:17')).toEqual({ siman: 451, seif: 17 })
    expect(parsePoint('361')).toEqual({ siman: 361 })
    expect(formatRange('405:4', '405:12')).toBe('תה:ד–יב')
    expect(formatRange('34:14', '35:7')).toBe('לד:יד – לה:ז')
    expect(formatRange('451:17')).toBe('תנא:יז')
    expect(splitAhsRange('14.2-9')).toEqual(['14.2', '14.9'])
    expect(splitAhsRange('8.20-9.4')).toEqual(['8.20', '9.4'])
  })

  it("gives 4 Tevet 5787's schedules (Hebcal)", () => {
    const [ahs, kitzur, daf] = yomiFor(new Date(2026, 11, 14, 12))
    expect(ahs).toMatchObject({
      range: 'או״ח תה:ד–יב',
      start: { sefer: 'ahs-oc', siman: 405, seif: 4 },
    })
    expect(kitzur).toMatchObject({
      range: 'לד:יד – לה:ז',
      start: { sefer: 'kitzur', siman: 34, seif: 14 },
    })
    expect(daf).toMatchObject({
      range: 'מ״ב תנא:יז',
      start: { sefer: 'mb', siman: 451, seif: 1 },
      sk: 17,
    })
  })
})
