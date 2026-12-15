#!/usr/bin/env node
/**
 * Adds English to the siman bundles that `ingest-sefaria.mjs` wrote: for each
 * bundle, every English version Sefaria has for the siman is fetched in one
 * request, versions without an open license (or not actually English) are
 * dropped, and each unit takes the best remaining version's text for it
 * (published translations first, then Sefaria's community translation, then
 * wiki ones; see content/english.ts). The text goes in the unit's `en`.
 * Mishna Berura: the English is per seif katan, so it goes on `seifim` by `n`.
 *
 * Which versions were used, with their licenses and how many units each
 * supplied, is recorded in public/content/sources.json under each sefer's
 * `translation` key, for the About screen.
 *
 * Usage:
 *   node scripts/ingest-english.mjs                  # every sefer (resumable)
 *   node scripts/ingest-english.mjs --sefer kitzur   # just these
 *   node scripts/ingest-english.mjs --force          # redo bundles already done
 * A bundle is marked done with `enChecked: true` (even when no English exists).
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { pickEnglish } from '../src/features/halacha/content/english.ts'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const OUT = join(ROOT, 'public/content')
const SEFARIA = 'https://www.sefaria.org/api/'
const PARALLEL = 6

const catalog = JSON.parse(
  readFileSync(join(ROOT, 'src/features/halacha/data/catalog.json'), 'utf8'),
)
const args = process.argv.slice(2)
const only = args.includes('--sefer') ? args[args.indexOf('--sefer') + 1].split(',') : null
const force = args.includes('--force')

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
async function getJson(url, attempt = 1) {
  try {
    const res = await fetch(url, { headers: { 'User-Agent': 'HalachaBaDerech-ingest/1.0' } })
    if (res.status === 404) return null
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return await res.json()
  } catch (err) {
    if (attempt >= 5) throw err
    await sleep(1000 * 2 ** attempt)
    return getJson(url, attempt + 1)
  }
}

const enc = (ref) => encodeURIComponent(ref.replace(/ /g, '_'))
const sources = JSON.parse(readFileSync(join(OUT, 'sources.json'), 'utf8'))

for (const sefer of catalog.sefarim) {
  if (only && !only.includes(sefer.id)) continue
  const dir = join(OUT, sefer.id)
  if (!existsSync(dir)) continue
  // The MB's English lives under "Mishnah Berurah" by seif katan; everyone else by seif.
  const files = readdirSync(dir).filter((f) => /^\d+\.json$/.test(f))
  const used = new Map(Object.entries(sources[sefer.id]?.translation?.counts ?? {}))
  const licenses = new Map(
    (sources[sefer.id]?.translation?.versions ?? []).map((v) => [v.versionTitle, v]),
  )
  let next = 0
  let done = 0
  await Promise.all(
    Array.from({ length: PARALLEL }, async () => {
      while (next < files.length) {
        const path = join(dir, files[next++])
        const bundle = JSON.parse(readFileSync(path, 'utf8'))
        if (bundle.enChecked && !force) continue
        const res = await getJson(
          `${SEFARIA}v3/texts/${enc(`${sefer.sefaria} ${bundle.siman}`)}?version=english%7Call`,
        )
        const picked = pickEnglish(res?.versions ?? [])
        for (const v of res?.versions ?? [])
          licenses.set(v.versionTitle, {
            versionTitle: v.versionTitle,
            license: v.license,
            versionSource: v.versionSource,
          })
        for (const unit of bundle.seifim) {
          delete unit.en
          const hit = picked.get(unit.n - 1)
          if (!hit) continue
          unit.en = hit.text
          used.set(hit.version, (used.get(hit.version) ?? 0) + 1)
        }
        bundle.enChecked = true
        writeFileSync(path, JSON.stringify(bundle))
        if (++done % 100 === 0) console.log(`  ${sefer.id}: ${done}/${files.length}`)
      }
    }),
  )
  if (used.size) {
    sources[sefer.id] = {
      ...sources[sefer.id],
      translation: {
        title: sefer.sefaria,
        versions: [...used.keys()].map((t) => ({ ...licenses.get(t), versionTitle: t })),
        counts: Object.fromEntries(used),
      },
    }
  }
  console.log(
    `${sefer.id}: ${done} bundles; English from ${[...used].map(([t, n]) => `${t} (${n})`).join(', ') || 'nothing'}`,
  )
  writeFileSync(join(OUT, 'sources.json'), JSON.stringify(sources))
}
