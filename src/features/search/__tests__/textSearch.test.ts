import { matchIds, queryWords, snippet } from '../textSearch'

describe('text search', () => {
  const shards = new Map<string, Record<string, number[]>>([
    ['kj', { כירה: [253001, 253002], כירים: [253003] }],
    ['ab', { אבל: [253002] }],
  ])

  it('ands whole words and lets the last be a prefix', () => {
    expect(matchIds(queryWords('כיר'), shards)).toEqual([253001, 253002, 253003])
    expect(matchIds(queryWords('אבל כירה'), shards)).toEqual([253002])
    expect(matchIds(queryWords('כירה אבל'), shards)).toEqual([253002])
    expect(matchIds(queryWords('מכירה'), shards)).toEqual([])
  })

  it('cuts a snippet around the matching word, not inside a longer one', () => {
    const s = snippet('אין מכירה כאן, אבל על הכירה מותר', queryWords('כירה'))
    expect(s.match).toBe('הכירה')
    expect(s.before.endsWith('על ')).toBe(true)
  })
})
