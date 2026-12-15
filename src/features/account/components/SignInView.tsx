import { AuthForm, Stack, Text } from '@beezyworks/design'
import { useRouter } from 'expo-router'
import React from 'react'

import { PageLayout } from '@/components/PageLayout'

import { controller } from '../services/controller'

// Apple first (App Store guideline 4.8): the system sheet on iOS, the
// browser flow on Android and web.
const PROVIDERS: ('apple' | 'google')[] = ['apple', 'google']

export function SignInView() {
  const router = useRouter()

  const leave = () => {
    if (router.canGoBack()) router.back()
    else router.replace('/settings')
  }

  return (
    <PageLayout title="Account" compact>
      <Stack width="100%" maxWidth={420} alignSelf="center" gap="md">
        <AuthForm
          providers={PROVIDERS}
          onProvider={async (provider) => {
            // The deep link can also land on the callback route (Android),
            // which takes the user to Settings itself.
            if (await controller.signInWithProvider(provider)) leave()
          }}
          onSignIn={async ({ email, password }) => {
            await controller.signInWithEmail(email, password)
            leave()
          }}
          onSignUp={({ name, email, password }) => controller.signUp(name, email, password)}
          onForgotPassword={(email) => controller.requestPasswordReset(email)}
        />
        <Text variant="detail">
          One Baderech account works across the siddur, Mishna, Limud and the other Baderech apps.
          Signing in stores your notes, bookmarks, where you were reading and your appearance and
          nosei keilim settings on our server, so they sync between your devices.
        </Text>
      </Stack>
    </PageLayout>
  )
}
