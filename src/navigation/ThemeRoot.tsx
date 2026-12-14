import { DesignSystemProvider, HeaderTypeface } from '@beezyworks/design'
import React from 'react'
import { useColorScheme } from 'react-native'

import { resolveTheme, usePreferencesStore } from '@/features/settings/store/preferencesStore'
import { brand } from '@/lib/brand'

/** Resolves the theme preference against the device's appearance and hands it, with the
 * reading-text choice and the app's header face (Cardo), to the DL. */
export function ThemeRoot({ children }: { children: React.ReactNode }) {
  const theme = usePreferencesStore((s) => s.theme)
  const content = usePreferencesStore((s) => s.content)
  const device = useColorScheme()
  return (
    <DesignSystemProvider
      mode={resolveTheme(theme, device === 'dark' ? 'dark' : 'light')}
      brand={brand}
      content={content}
      headerTypeface={HeaderTypeface.Cardo}
    >
      {children}
    </DesignSystemProvider>
  )
}
