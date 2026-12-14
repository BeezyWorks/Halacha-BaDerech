import { Redirect, useLocalSearchParams } from 'expo-router'

import { seferHref } from '@/lib/navigation/hrefs'

/** Old URL of a chelek's list. */
export default function Moved() {
  const { sefer } = useLocalSearchParams<{ sefer: string }>()
  return <Redirect href={seferHref(sefer)} />
}
