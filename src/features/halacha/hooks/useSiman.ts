import { useEffect, useState } from 'react'

import type { SimanBundle } from '../content/types'
import { mergePage } from '../page/pageData'
import { simanRepository } from '../services/simanRepository'

export type SimanState =
  { status: 'loading' } | { status: 'missing' } | { status: 'ready'; bundle: SimanBundle }

export function useSiman(sefer: string, siman: number): SimanState {
  const [state, setState] = useState<SimanState>({ status: 'loading' })
  useEffect(() => {
    let cancelled = false
    setState({ status: 'loading' })
    simanRepository.getSiman(sefer, siman).then((bundle) => {
      if (!cancelled) setState(bundle ? { status: 'ready', bundle } : { status: 'missing' })
    })
    return () => {
      cancelled = true
    }
  }, [sefer, siman])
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
  useEffect(() => {
    let cancelled = false
    setState({ status: 'loading' })
    Promise.all([
      simanRepository.getSiman(key, siman),
      key === 'oc' ? simanRepository.getSiman('mb', siman) : Promise.resolve(undefined),
    ]).then(([bundle, mb]) => {
      if (cancelled) return
      if (!bundle) return setState({ status: 'missing' })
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
  }, [key, siman])
  return state
}
