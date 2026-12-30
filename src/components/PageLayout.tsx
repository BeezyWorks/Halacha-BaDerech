import { Screen, ScrollStack, Stack } from '@beezyworks/design'
import React from 'react'

import { PageTop, type PageTopProps } from './PageTop'

/** Every non-list page: the page top over a scrolling column. */
export function PageLayout({ children, ...top }: PageTopProps & { children: React.ReactNode }) {
  return (
    <Screen width="content" edgeToEdge>
      <ScrollStack padding="md" gap="lg" keyboardShouldPersistTaps="handled">
        <PageTop {...top} />
        <Stack gap="lg">{children}</Stack>
      </ScrollStack>
    </Screen>
  )
}
