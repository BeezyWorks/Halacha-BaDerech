import { AccountCard, Button, Stack } from '@beezyworks/design'
import { useRouter } from 'expo-router'
import React, { useState } from 'react'

import { controller } from '../services/controller'
import { useAccountStore } from '../store/accountStore'
import { SYNC_STATUS } from '../syncStatus'
import { useDeleteAccountPrompt, useEditNamePrompt } from './AccountPrompts'

/**
 * The account block at the top of Settings: a sign-in prompt, or who is signed
 * in with the sync status, "Sync now", edit name, sign out and delete account.
 */
export function AccountDetail() {
  const router = useRouter()
  const status = useAccountStore((s) => s.status)
  const user = useAccountStore((s) => s.user)
  const syncState = useAccountStore((s) => s.syncState)
  const showDelete = useDeleteAccountPrompt()
  const showEditName = useEditNamePrompt()
  const [syncing, setSyncing] = useState(false)

  if (status === 'loading' && !user) return null

  if (status !== 'signedIn' || !user) {
    return (
      <AccountCard
        signInTitle="Sign in"
        signInMessage="Keep your notes, bookmarks, reading place and settings in sync across your devices."
        signInLabel="Sign in"
        onSignIn={() => router.push('/account/sign-in')}
      />
    )
  }

  const sync = SYNC_STATUS[syncState]
  const syncNow = async () => {
    setSyncing(true)
    try {
      await controller.syncNow()
    } catch {
      // The status line already reports offline/paused.
    } finally {
      setSyncing(false)
    }
  }

  return (
    <AccountCard user={user} status={sync.label} statusTone={sync.tone}>
      <Button
        title="Sync now"
        size="sm"
        fullWidth
        loading={syncing || syncState === 'syncing'}
        onPress={syncNow}
      />
      <Stack direction="row" align="center" gap="sm">
        <Stack grow width={0}>
          <Button title="Edit name" variant="outline" size="sm" fullWidth onPress={showEditName} />
        </Stack>
        <Stack grow width={0}>
          <Button
            title="Sign out"
            variant="outline"
            size="sm"
            fullWidth
            onPress={() => controller.signOut()}
          />
        </Stack>
      </Stack>
      <Button title="Delete account" variant="destructiveGhost" size="sm" onPress={showDelete} />
    </AccountCard>
  )
}
