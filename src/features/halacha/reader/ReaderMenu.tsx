import { IconButton, OverflowMenu, type OverflowMenuItem } from '@beezyworks/design'
import { useRouter } from 'expo-router'
import React from 'react'

import { GlassPill, glassIcon } from '@/components/GlassPill'
import { useReportIssue } from '../../feedback/useReportIssue'
import { useHistoryStore } from '../../history/store/historyStore'
import { useShareSeif } from '../../share/ShareSheet'
import { seferName, seifLabel, simanLabel } from '../types'

/**
 * The reader header's trailing actions, in one glass pill: Appearance, and a "⋯" overflow
 * (DL `OverflowMenu`) with Share and Report an issue, as Siddur's reader header has.
 * `seif`: the seif being read, when the screen knows it (the tablet page); otherwise the last
 * location in this siman, if any.
 */
export function ReaderMenu({
  sefer,
  siman,
  seif,
}: {
  sefer: string
  siman: number
  seif?: number
}) {
  const router = useRouter()
  const openReport = useReportIssue()
  const shareSeif = useShareSeif()
  // Select the stable slice; derive the seif from it.
  const last = useHistoryStore((s) => s.lastLocation)
  const at = seif ?? (last?.sefer === sefer && last.siman === siman ? last.seif : undefined)

  const items: OverflowMenuItem[] = [
    // With no seif known, the siman itself (seif 1 is its plain link).
    {
      key: 'share',
      label: 'Share',
      icon: 'share',
      onPress: () => shareSeif({ sefer, siman, seif: at ?? 1 }),
    },
    {
      key: 'report',
      label: 'Report an issue',
      icon: 'alert-circle',
      onPress: () =>
        openReport({
          kinds: ['other', 'text', 'translation', 'bug'],
          summary: at
            ? seifLabel({ sefer, siman, seif: at })
            : `${seferName(sefer)} ${simanLabel(siman)}`,
          where: { sefer, siman, seif: at ?? null },
        }),
    },
  ]

  return (
    <GlassPill>
      <IconButton
        {...glassIcon}
        name="text-size"
        accessibilityLabel="Appearance"
        onPress={() => router.push('/appearance')}
      />
      <OverflowMenu items={items} accessibilityLabel="More" />
    </GlassPill>
  )
}
