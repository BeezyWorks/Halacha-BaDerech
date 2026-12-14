import { Redirect, useLocalSearchParams } from 'expo-router'

import { simanHref } from '@/lib/navigation/hrefs'

/** Old URL of a Mishna Berura siman. */
export default function Moved() {
  const p = useLocalSearchParams<{ siman: string; seif?: string }>()
  return <Redirect href={simanHref('mb', Number(p.siman), Number(p.seif) || undefined)} />
}
