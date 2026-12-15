#!/usr/bin/env node
/**
 * Packs public/content for the native apps, which must work offline: one
 * SQLite file per sefer in assets/content/<sefer>.db holding every file the
 * app loads for it (its siman bundles, index.json and its search shards), plus
 * common.db (sources.json). Each row is `file(path, data)`, `path` as
 * contentRepository asks for it ("oc/253.json", "search/oc/kj.json") and
 * `data` zlib-compressed JSON (decoded with fflate's unzlibSync). Also writes
 * src/features/reader/services/dbAssets.ts: the requires, and a version per
 * file (a hash of its contents) so the app copies a database out of the
 * bundle again only when it changed — as Limud packs Shas.
 *
 * Usage: node scripts/pack-native.mjs   (after ingests and build-search)
 */
import { createHash } from 'node:crypto'
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { fileURLToPath } from 'node:url'
import { deflateSync } from 'node:zlib'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const CONTENT = join(ROOT, 'public/content')
const OUT = join(ROOT, 'assets/content')
const catalog = JSON.parse(
  readFileSync(join(ROOT, 'src/features/halacha/data/catalog.json'), 'utf8'),
)

const walk = (dir) =>
  existsSync(dir)
    ? readdirSync(dir).flatMap((f) => {
        const p = join(dir, f)
        return statSync(p).isDirectory() ? walk(p) : f.endsWith('.json') ? [p] : []
      })
    : []

function pack(name, files) {
  const path = join(OUT, `${name}.db`)
  rmSync(path, { force: true })
  const db = new DatabaseSync(path)
  db.exec('CREATE TABLE file (path TEXT PRIMARY KEY, data BLOB NOT NULL) WITHOUT ROWID')
  const insert = db.prepare('INSERT INTO file (path, data) VALUES (?, ?)')
  const hash = createHash('sha256')
  db.exec('BEGIN')
  for (const f of files.sort()) {
    const rel = relative(CONTENT, f)
    // Re-serialize: drops any pretty-printing before compressing.
    const json = JSON.stringify(JSON.parse(readFileSync(f, 'utf8')))
    hash.update(rel).update(json)
    insert.run(rel, deflateSync(json, { level: 9 }))
  }
  db.exec('COMMIT')
  db.exec('VACUUM')
  db.close()
  const size = statSync(path).size
  console.log(`${name}: ${files.length} files, ${(size / 1e6).toFixed(1)} MB`)
  return { name, version: hash.digest('hex').slice(0, 12), size }
}

mkdirSync(OUT, { recursive: true })
const packed = [pack('common', [join(CONTENT, 'sources.json')])]
for (const sefer of catalog.sefarim) {
  packed.push(
    pack(sefer.id, [...walk(join(CONTENT, sefer.id)), ...walk(join(CONTENT, 'search', sefer.id))]),
  )
}

const lines = packed.map(
  (p) =>
    `  '${p.name}': { asset: require('../../../../assets/content/${p.name}.db'), version: '${p.version}' },`,
)
writeFileSync(
  join(ROOT, 'src/features/reader/services/dbAssets.ts'),
  `// Written by scripts/pack-native.mjs. One SQLite file per sefer (and common.db), bundled in the native apps.
export const dbAssets: Record<string, { asset: number; version: string }> = {
${lines.join('\n')}
}
`,
)
console.log(
  `${(packed.reduce((n, p) => n + p.size, 0) / 1e6).toFixed(1)} MB in ${packed.length} files`,
)
