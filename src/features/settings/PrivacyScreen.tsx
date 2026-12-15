import { Stack, Text } from '@beezyworks/design'
import React from 'react'

import { PageLayout } from '@/components/PageLayout'

/** Public at /settings/privacy (the App Store privacy policy URL). */
export function PrivacyScreen() {
  return (
    <PageLayout title="Privacy policy">
      <Text variant="body">
        Halacha BaDerech works without an account. There are no analytics, no advertising and no
        third-party trackers, and nothing personal leaves your device unless you choose to sign in.
      </Text>
      <Stack gap="xs">
        <Text variant="bodyStrong">On your device</Text>
        <Text variant="body">
          Your notes, bookmarks, reading history and settings are saved on your device (in the app's
          local storage, or your browser's local storage on the web). Without an account they are
          never sent to us or anyone else. Deleting the app or clearing your browser data removes
          them.
        </Text>
      </Stack>
      <Stack gap="xs">
        <Text variant="bodyStrong">If you sign in</Text>
        <Text variant="body">
          Signing in is optional. It uses the Baderech account shared by our apps (with Apple,
          Google or an email and password), which keeps your name and email address. While you are
          signed in, your notes, bookmarks, where you were reading and your appearance and nosei
          keilim settings are stored with your account on our server (auth.baderech.app) so they
          sync between your devices. They are not shared with anyone or used for anything else.
          Signing out stops syncing and leaves this device's copy as it is. Deleting your account in
          Settings permanently deletes the account and everything stored with it.
        </Text>
      </Stack>
      <Stack gap="xs">
        <Text variant="bodyStrong">Network use</Text>
        <Text variant="body">
          The app downloads the texts you read (Shulchan Aruch, Mishna Berura and Kitzur) from this
          app's own web host. Like any web server, it may keep standard technical request logs (such
          as IP address and time of request) for reliability and security. We do not use these logs
          to identify or track you, and no personal information is sent in the requests.
        </Text>
      </Stack>
      <Stack gap="xs">
        <Text variant="bodyStrong">Changes</Text>
        <Text variant="body">
          If this policy ever changes, the updated version will be posted on this page.
        </Text>
      </Stack>
    </PageLayout>
  )
}
