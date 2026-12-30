import { useEffect, useState } from 'react'

import type { SimanBundle } from '../content/types'
import { isCovered } from '../coverage'
import { mergePage } from '../page/pageData'
import { simanRepository } from '../services/simanRepository'

/** `missing`: the app has no text for this siman. `error`: it has, but it couldn't be loaded. */
export type SimanState =
  | { status: 'loading' }
  | { status: 'missing' }
  | { status: 'error'; retry: () => void }
  | { status: 'ready'; bundle: SimanBundle }

/** What a finished load means: no bundle is only `missing` where the catalog says there is no text. */
export function settledState(
  sefer: string,
  siman: number,
  bundle: SimanBundle | null,
  retry: () => void,
): SimanState {
  if (bundle) return { status: 'ready', bundle }
  return isCovered(sefer, siman) ? { status: 'error', retry } : { status: 'missing' }
}

export function useSiman(sefer: string, siman: number): SimanState {
  const [state, setState] = useState<SimanState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let cancelled = false
    setState({ status: 'loading' })
    simanRepository.getSiman(sefer, siman).then((bundle) => {
      if (!cancelled) setState(settledState(sefer, siman, bundle, () => setAttempt((n) => n + 1)))
    })
    return () => {
      cancelled = true
    }
  }, [sefer, siman, attempt])
  return state
}

/**
 * A siman as the phone's reader shows it. On Orach Chaim (opened as the
 * Shulchan Aruch or the Mishna Berura) that is the Shulchan Aruch with the
 * Mishna Berura and the Biur Halacha as two more of its nosei keilim, as on
 * the tablet page (`mergePage`); the bundle is Orach Chaim's.
 */
export function useReaderSiman(sefer: string, siman: number): SimanState {
  const oc = sefer === 'oc' || sefer === 'mb'
  const key = oc ? 'oc' : sefer
  const [state, setState] = useState<SimanState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let cancelled = false
    setState({ status: 'loading' })
    Promise.all([
      simanRepository.getSiman(key, siman),
      key === 'oc' ? simanRepository.getSiman('mb', siman) : Promise.resolve(undefined),
    ]).then(([bundle, mb]) => {
      if (cancelled) return
      if (!bundle) return setState(settledState(key, siman, null, () => setAttempt((n) => n + 1)))
      const page = mergePage(bundle, mb ?? undefined)
      setState({
        status: 'ready',
        bundle:
          page.units === bundle.seifim
            ? bundle
            : { ...bundle, seifim: page.units, commentary: page.comments },
      })
    })
    return () => {
      cancelled = true
    }
  }, [key, siman, attempt])
  return state
}
