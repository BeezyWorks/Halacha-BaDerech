import { Redirect, useLocalSearchParams } from 'expo-router'

import { simanHref } from '@/lib/navigation/hrefs'

/** Old URL of a Shulchan Aruch siman. */
export default function Moved() {
  const p = useLocalSearchParams<{ sefer: string; siman: string; seif?: string }>()
  return <Redirect href={simanHref(p.sefer, Number(p.siman), Number(p.seif) || undefined)} />
}
