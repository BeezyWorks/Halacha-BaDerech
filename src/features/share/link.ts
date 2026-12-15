import { Platform } from 'react-native'

import { type SeifLocation, seifLabel } from '../halacha/types'

/** Where the web app is served. Native builds share links to it, since a shared
 * link must open for someone without the app. On web the page's own origin wins
 * (preview deploys and localhost share themselves). */
export const SITE_URL = process.env.EXPO_PUBLIC_SITE_URL ?? 'https://halacha.baderech.app'

export function siteOrigin(): string {
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin
  }
  return SITE_URL.replace(/\/+$/, '')
}

/** The reader's URL for a seif: `/oc/328?seif=2`, as `simanHref` builds it (seif 1 is the default). */
export function seifPath({ sefer, siman, seif }: SeifLocation): string {
  const query = seif > 1 ? `?seif=${seif}` : ''
  return `/${encodeURIComponent(sefer)}/${siman}${query}`
}

export const seifUrl = (location: SeifLocation, origin = siteOrigin()) =>
  `${origin}${seifPath(location)}`

/** What the share sheet sends: the seif's Hebrew name, then its link. */
export const shareMessage = (location: SeifLocation, url = seifUrl(location)) =>
  `${seifLabel(location)}\n${url}`
