import { Redirect } from 'expo-router'

import { seferHref } from '@/lib/navigation/hrefs'

/** Old URL (the Mishna Berura tab): its simanim are Orach Chaim's. */
export default function Moved() {
  return <Redirect href={seferHref('oc')} />
}
