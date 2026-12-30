import { Stack, Toast } from '@beezyworks/design'
import React from 'react'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { useToastStore } from './toastStore'

/** Clears the reader's siman pill. */
const ABOVE_PILL = 88

/** Draws the current toast over everything, open sheets included. */
export function ToastRoot() {
  const toast = useToastStore((s) => s.toast)
  const n = useToastStore((s) => s.n)
  const hide = useToastStore((s) => s.hide)
  const insets = useSafeAreaInsets()
  if (!toast) return null
  return (
    <Stack position="absoluteFill" zIndex={1100} pointerEvents="box-none">
      <Toast
        visible
        message={toast.message}
        actionLabel={toast.actionLabel}
        onAction={() => {
          toast.onAction?.()
          hide()
        }}
        onDismiss={hide}
        restartKey={n}
        bottomOffset={insets.bottom + ABOVE_PILL}
      />
    </Stack>
  )
}
