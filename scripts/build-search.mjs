#!/usr/bin/env node
/**
 * Builds the search index from the siman bundles in public/content: for each
 * sefer, every word of the text itself (not the nosei keilim) → the units it
 * appears in. Words are normalized and indexed with and without leading
 * clitics by src/features/search/normalize.ts, which the app's query uses too.
 *
 * Output: public/content/search/<sefer>/<shard>.json, one file per first two
 * letters of a word (`shardOf`), each `{ word: [unitId, …] }` with unit ids
 * `siman × 1000 + seif` (seif katan for the Mishna Berura), sorted. The app
 * fetches only the shards a query's words fall in.
 *
 * Usage: node scripts/build-search.mjs   (after the ingests; rerun when content changes)
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { hebrewWords, indexForms, shardOf, unitId } from '../src/features/search/normalize.ts'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const CONTENT = join(ROOT, 'public/content')
const OUT = join(CONTENT, 'search')
const catalog = JSON.parse(
  readFileSync(join(ROOT, 'src/features/halacha/data/catalog.json'), 'utf8'),
)

rmSync(OUT, { recursive: true, force: true })
let files = 0
let bytes = 0
for (const sefer of catalog.sefarim) {
  const dir = join(CONTENT, sefer.id)
  if (!existsSync(dir)) continue
  const index = new Map()
  for (const f of readdirSync(dir).filter((f) => /^\d+\.json$/.test(f))) {
    const bundle = JSON.parse(readFileSync(join(dir, f), 'utf8'))
    for (const unit of bundle.seifim) {
      if (!unit.n) continue
      const id = unitId(bundle.siman, unit.n)
      for (const word of hebrewWords(unit.text)) {
        for (const form of indexForms(word)) {
          let ids = index.get(form)
          if (!ids) index.set(form, (ids = new Set()))
          ids.add(id)
        }
      }
    }
  }
  const shards = new Map()
  for (const [word, ids] of index) {
    const key = shardOf(word)
    if (!shards.has(key)) shards.set(key, {})
    shards.get(key)[word] = [...ids].sort((a, b) => a - b)
  }
  mkdirSync(join(OUT, sefer.id), { recursive: true })
  for (const [key, words] of shards) {
    const json = JSON.stringify(words)
    writeFileSync(join(OUT, sefer.id, `${key}.json`), json)
    files++
    bytes += json.length
  }
  console.log(`${sefer.id}: ${index.size} words in ${shards.size} shards`)
}
console.log(`${files} files, ${(bytes / 1e6).toFixed(1)} MB`)
