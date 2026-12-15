import { Button, Screen, Stack, Text } from '@beezyworks/design'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useEffect, useState } from 'react'
import { Platform } from 'react-native'

import { controller } from '../services/controller'
import { accountErrorMessage, SOCIAL_FAILED } from '../services/errors'
import { type HandoffParams, parseHandoffUrl } from '../services/handoff'

// Keeps the token (or a provider's error) out of history and the address bar.
function stripFragment() {
  try {
    window.history.replaceState(null, '', window.location.pathname)
  } catch {
    // Not a browser.
  }
}

// The fragment is stripped on first read and effects can run twice, so the
// parsed result is kept for the page load.
let webCache: HandoffParams | null = null
function webParams(): HandoffParams {
  if (webCache) return webCache
  const url =
    typeof window !== 'undefined' && window.location
      ? window.location.search + window.location.hash
      : ''
  stripFragment()
  webCache = parseHandoffUrl(url)
  return webCache
}

/** Where browser sign-in and email verification return: on the web
 * `/account/callback#ott=…`, in the apps
 * `halachabaderech://account/callback?ott=…`. Either may carry `error`. */
export function AccountCallbackView() {
  const router = useRouter()
  const query = useLocalSearchParams<{ ott?: string; error?: string }>()
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const ott = typeof query.ott === 'string' ? query.ott : undefined
    const params = Platform.OS === 'web' ? { ...webParams(), ...(ott && { ott }) } : { ott }
    const exchange = params.ott
      ? controller.completeHandoff(params.ott)
      : Promise.reject(new Error(SOCIAL_FAILED))
    exchange.then(
      () => {
        // Replace the callback with Settings, where the account lives.
        router.replace('/settings')
      },
      (e) => {
        // The router can restore the URL it first saw; strip it again.
        stripFragment()
        setTimeout(stripFragment, 300)
        setError(e instanceof Error && e.message ? e.message : accountErrorMessage(e))
      },
    )
  }, [query.ott, router])

  return (
    <Screen width="content">
      <Stack grow align="center" justify="center" gap="md" padding="lg">
        {error ? (
          <>
            <Text variant="body" align="center">
              {error}
            </Text>
            <Button title="Back to sign in" onPress={() => router.replace('/account/sign-in')} />
          </>
        ) : (
          <Text variant="body" secondary>
            Signing you in…
          </Text>
        )}
      </Stack>
    </Screen>
  )
}
