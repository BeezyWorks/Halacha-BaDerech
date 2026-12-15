import type { WordsTarget } from '../reader/components/Words'
import { gematria } from './content/parse'
import type { Comment } from './content/types'
import { seferById, worksById } from './data/catalog'
import { seifLabel, simanLabel } from './types'

/**
 * What a long-pressed word looks up: a Sefaria ref that steers the live
 * dictionary lookup to the sense in context, and the Hebrew label shown under
 * the word. `scope` must be unique per rendered copy of the text (the reader
 * and the seif sheet can show the same seif), so only the pressed word lights.
 */

/** A seif of a sefer (Shulchan Aruch, Kitzur, Aruch HaShulchan). */
export function seifWords(scope: string, sefer: string, siman: number, seif: number): WordsTarget {
  const title = seferById(sefer)?.sefaria
  return {
    scope: `${scope}:${sefer}/${siman}/${seif}`,
    base: {
      source: 'other',
      ref: title ? `${title} ${siman}:${seif}` : undefined,
      whereLabel: seifLabel({ sefer, siman, seif }),
    },
  }
}

/** A seif katan of the Mishna Berura. */
export function mbWords(scope: string, siman: number, sk: number): WordsTarget {
  return {
    scope: `${scope}:mb/${siman}/sk${sk}`,
    base: {
      source: 'other',
      ref: sk ? `${seferById('mb')?.sefaria ?? 'Mishnah Berurah'} ${siman}:${sk}` : undefined,
      whereLabel: `משנה ברורה ${simanLabel(siman)}${sk ? ` ס״ק ${gematria(sk)}` : ''}`,
    },
  }
}

/** A comment of one of the nosei keilim on a sefer (the Mishna Berura's seifim katanim among them). */
export function commentWords(
  scope: string,
  sefer: string,
  siman: number,
  work: string,
  c: Pick<Comment, 'seif' | 'sk' | 'label'>,
): WordsTarget {
  if (work === 'mb') return mbWords(scope, siman, c.sk)
  const w = worksById[work]
  const title = w?.parts[sefer]?.title
  return {
    scope: `${scope}:${sefer}/${siman}/${work}/${c.seif}/${c.sk}`,
    base: {
      source: 'other',
      ref: title && c.sk ? `${title} ${siman}:${c.sk}` : undefined,
      whereLabel: `${w?.he ?? work} ${simanLabel(siman)} (${c.label})`,
    },
  }
}
