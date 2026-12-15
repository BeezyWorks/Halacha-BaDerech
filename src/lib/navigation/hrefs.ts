import type { LastLocation } from '@/features/history/store/historyStore'

/** A siman's reader, optionally opened at one seif (or, in the Mishna Berura, one seif katan). */
export function simanHref(sefer: string, siman: number, seif?: number, sk?: number) {
  return {
    pathname: '/[sefer]/[siman]',
    params: {
      sefer,
      siman: String(siman),
      ...(seif && seif > 1 ? { seif: String(seif) } : {}),
      ...(sk ? { sk: String(sk) } : {}),
    },
  } as const
}

export const hrefFor = (location: LastLocation) =>
  simanHref(location.sefer, location.siman, location.seif)

/** A sefer's own page: its hilchos (a Shulchan Aruch chelek) or its simanim (the Kitzur). */
export const seferHref = (sefer: string) => ({ pathname: '/[sefer]', params: { sefer } }) as const

/** One section of a chelek: its simanim. */
export const hilchosHref = (chelek: string, index: number) =>
  ({
    pathname: '/[sefer]/hilchos/[index]',
    params: { sefer: chelek, index: String(index) },
  }) as const
