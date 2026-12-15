import AsyncStorage from '@react-native-async-storage/async-storage'
import Constants from 'expo-constants'
import { Platform } from 'react-native'

import { createFeedbackClient } from './client'

export { FeedbackRejectedError } from './client'
export type { FeedbackClient } from './client'

/** The shared BeezyWorks Accounts service, which also takes every app's reports. */
export const AUTH_URL = (process.env.EXPO_PUBLIC_AUTH_URL ?? 'https://auth.baderech.app').replace(
  /\/$/,
  '',
)

/** This app's reports, to the shared endpoint as `halacha` (as Siddur sends `siddur`). No
 * accounts here yet, so reports are anonymous unless the user leaves a contact. */
export const feedback = createFeedbackClient({
  baseUrl: AUTH_URL,
  app: 'halacha',
  meta: () => ({
    appVersion: Constants.expoConfig?.version ?? undefined,
    platform: Platform.OS === 'web' ? 'web' : `${Platform.OS} ${Platform.Version ?? ''}`.trim(),
    locale: Intl.DateTimeFormat().resolvedOptions().locale,
  }),
  storage: AsyncStorage,
})
