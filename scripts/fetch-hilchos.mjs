#!/usr/bin/env node
/**
 * Writes src/features/halacha/data/hilchos.json: each Shulchan Aruch chelek's
 * hilchos (Sefaria's "Topic" structure), as `{ title, from, to }` siman ranges.
 * The Mishna Berura and the Aruch HaShulchan follow the Shulchan Aruch's
 * simanim, so they share these. A section that starts or ends mid-siman
 * (Yoreh De'ah 297, Choshen Mishpat 171-175) keeps the whole siman.
 *
 * Usage: node scripts/fetch-hilchos.mjs
 */
import { writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const CHELAKIM = {
  oc: 'Shulchan Arukh, Orach Chayim',
  yd: "Shulchan Arukh, Yoreh De'ah",
  eh: 'Shulchan Arukh, Even HaEzer',
  cm: 'Shulchan Arukh, Choshen Mishpat',
}

/** "Shulchan Arukh, Yoreh De'ah 297:1-40" → [297, 297]; "… 171:1-175:4" → [171, 175]. */
function simanRange(ref) {
  const span = ref.slice(ref.lastIndexOf(' ') + 1)
  const [a, b = a] = span.split('-')
  const from = parseInt(a, 10)
  const to = b.includes(':') ? parseInt(b, 10) : a.includes(':') ? from : parseInt(b, 10)
  return [from, to]
}

const out = {}
for (const [id, title] of Object.entries(CHELAKIM)) {
  const res = await fetch(
    `https://www.sefaria.org/api/v2/index/${encodeURIComponent(title.replace(/ /g, '_'))}`,
  )
  const index = await res.json()
  out[id] = index.alts.Topic.nodes.map((node) => {
    const [from, to] = simanRange(node.wholeRef)
    return { title: node.heTitle.trim(), from, to }
  })
}
writeFileSync(
  join(ROOT, 'src/features/halacha/data/hilchos.json'),
  JSON.stringify(out, null, 2) + '\n',
)
console.log(
  Object.entries(out)
    .map(([k, v]) => `${k}: ${v.length}`)
    .join(', '),
)
