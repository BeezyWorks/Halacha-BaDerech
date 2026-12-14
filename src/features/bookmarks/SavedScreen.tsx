import React from 'react'

import { PageLayout } from '@/components/PageLayout'
import { SavedList } from './components/SavedList'

/** Bookmarks and notes, newest first. */
export function SavedScreen() {
  return (
    <PageLayout title="Saved">
      <SavedList />
    </PageLayout>
  )
}
