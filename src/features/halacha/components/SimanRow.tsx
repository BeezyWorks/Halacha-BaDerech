import { ListRow } from '@beezyworks/design'
import { useRouter } from 'expo-router'
import React from 'react'

import { simanHref } from '@/lib/navigation/hrefs'
import { usePreferencesStore } from '../../settings/store/preferencesStore'
import type { SimanEntry } from '../search/searchSimanim'
import { simanLabel } from '../types'
import { chelekOf, openSefer } from '../works'

/** A siman in a list: opens in the work last read in its chelek, where that work has it. */
export function SimanRow({ entry, isLast }: { entry: SimanEntry; isLast?: boolean }) {
  const router = useRouter()
  const chelek = chelekOf(entry.sefer)
  const preferred = usePreferencesStore((s) => s.workFor[chelek])
  return (
    <ListRow
      rtl
      title={simanLabel(entry.n)}
      subtitle={entry.title ?? (entry.covered ? undefined : 'Not available')}
      dimmed={!entry.covered}
      showChevron
      isLast={isLast}
      onPress={
        entry.covered
          ? () => router.push(simanHref(openSefer(chelek, preferred, entry.n), entry.n))
          : undefined
      }
    />
  )
}
