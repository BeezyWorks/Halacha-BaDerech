import { EmptyState } from '@beezyworks/design'
import React from 'react'

/** The siman's text exists but didn't arrive (a dropped connection). */
export function LoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <EmptyState
      icon="book-text"
      title="Couldn't load this siman"
      subtitle="Check your connection and try again."
      actionLabel="Retry"
      onAction={onRetry}
    />
  )
}
