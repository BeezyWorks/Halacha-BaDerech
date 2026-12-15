import { ConfirmPrompt, TextField } from '@beezyworks/design'
import { useRouter } from 'expo-router'
import { useEffect, useRef, useState } from 'react'

import { useSheet } from '@/features/sheet/SheetRoot'
import { controller, SessionExpiredError } from '../services/controller'
import { useAccountStore } from '../store/accountStore'

/** Confirms deleting the account; asks for the password when the session is
 * too old and the account has one, else sends the user to sign in again. */
function DeletePrompt() {
  const router = useRouter()
  const { dismiss } = useSheet()
  const [needsPassword, setNeedsPassword] = useState(false)
  const [password, setPassword] = useState('')

  return (
    <ConfirmPrompt
      destructive
      title="Delete your account?"
      message="This permanently deletes your Baderech account for every app that uses it, such as the siddur, Mishna and Limud, and everything saved to it. Your notes, bookmarks and settings on this device stay as they are."
      confirmLabel="Delete account"
      onCancel={dismiss}
      onConfirm={async () => {
        try {
          await controller.deleteAccount(needsPassword ? password : undefined)
          dismiss()
        } catch (error) {
          if (!(error instanceof SessionExpiredError)) throw error
          if (await controller.hasPassword().catch(() => false)) {
            setNeedsPassword(true)
            throw new Error('Enter your password to confirm.')
          }
          // Social-only account: only a fresh sign-in will do. The prompt
          // comes back once the user has signed in again.
          useAccountStore.setState({ resumeDelete: true })
          dismiss()
          router.push('/account/sign-in')
        }
      }}
    >
      {needsPassword && (
        <TextField
          variant="boxed"
          size="lg"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete="current-password"
          textContentType="password"
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="Password"
          accessibilityLabel="Password"
        />
      )}
    </ConfirmPrompt>
  )
}

function EditNamePrompt() {
  const { dismiss } = useSheet()
  const [name, setName] = useState(useAccountStore.getState().user?.name ?? '')

  return (
    <ConfirmPrompt
      title="Edit your name"
      message=""
      confirmLabel="Save"
      onCancel={dismiss}
      onConfirm={async () => {
        const trimmed = name.trim()
        if (!trimmed) throw new Error('Enter your name.')
        await controller.updateName(trimmed)
        dismiss()
      }}
    >
      <TextField
        variant="boxed"
        size="lg"
        value={name}
        onChangeText={setName}
        autoComplete="name"
        textContentType="name"
        autoCapitalize="words"
        placeholder="Name"
        accessibilityLabel="Name"
      />
    </ConfirmPrompt>
  )
}

export function useDeleteAccountPrompt() {
  const { show } = useSheet()
  return () => show({ content: <DeletePrompt /> })
}

export function useEditNamePrompt() {
  const { show } = useSheet()
  return () => show({ content: <EditNamePrompt /> })
}

/** Mounted once inside `SheetRoot`: restores the session at launch and
 * re-offers a delete that needed a fresh sign-in. */
export function AccountHost() {
  const showDelete = useDeleteAccountPrompt()
  const resumeDelete = useAccountStore((s) => s.resumeDelete)
  const status = useAccountStore((s) => s.status)
  const restored = useRef(false)

  useEffect(() => {
    if (restored.current) return
    restored.current = true
    controller.restore().catch(() => undefined)
  }, [])

  useEffect(() => {
    if (resumeDelete && status === 'signedIn') {
      useAccountStore.setState({ resumeDelete: false })
      showDelete()
    }
  }, [resumeDelete, status, showDelete])

  return null
}
