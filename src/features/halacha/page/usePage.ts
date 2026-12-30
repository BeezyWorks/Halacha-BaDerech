import { useEffect, useState } from 'react'

import { isCovered } from '../coverage'
import { simanRepository } from '../services/simanRepository'
import { type PageData, mergePage } from './pageData'

export type PageState =
  | { status: 'loading' }
  | { status: 'missing' }
  | { status: 'error'; retry: () => void }
  | { status: 'ready'; page: PageData }

/** A chelek's siman as a page: the Shulchan Aruch, and on Orach Chaim the Mishna Berura with it. */
export function usePage(chelek: string, siman: number): PageState {
  const [state, setState] = useState<PageState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let cancelled = false
    setState({ status: 'loading' })
    Promise.all([
      simanRepository.getSiman(chelek, siman),
      chelek === 'oc' ? simanRepository.getSiman('mb', siman) : Promise.resolve(undefined),
    ]).then(([sa, mb]) => {
      if (cancelled) return
      if (sa) setState({ status: 'ready', page: mergePage(sa, mb ?? undefined) })
      else if (isCovered(chelek, siman))
        setState({ status: 'error', retry: () => setAttempt((n) => n + 1) })
      else setState({ status: 'missing' })
    })
    return () => {
      cancelled = true
    }
  }, [chelek, siman, attempt])
  return state
}
