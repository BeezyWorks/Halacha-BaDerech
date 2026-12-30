import { ListRow, SettingsCard, Text } from '@beezyworks/design'
import Constants from 'expo-constants'
import { useRouter } from 'expo-router'
import React from 'react'

import { PageLayout } from '@/components/PageLayout'
import { AccountDetail } from '@/features/account/components/AccountDetail'
import { DataSettings } from './components/DataSettings'
import { NoseiKeilimSettings } from './components/NoseiKeilimSettings'
import { seferById } from '../halacha/data/catalog'

/** Nosei keilim are chosen per sefer: each chelek of the Shulchan Aruch and the Mishna Berura
 * (Biur Halacha). Their names stay in Hebrew, as the works' own names do. */
const NOSEI_KEILIM_SECTIONS = ['oc', 'yd', 'eh', 'cm', 'mb'].map((sefer) => ({
  sefer,
  title: sefer === 'mb' ? 'משנה ברורה' : `נושאי כלים · ${seferById(sefer)?.he ?? sefer}`,
}))

export function SettingsScreen() {
  const router = useRouter()

  return (
    <PageLayout title="Settings" compact>
      <AccountDetail />

      <SettingsCard rtl={false}>
        <ListRow title="Appearance" showChevron isLast onPress={() => router.push('/appearance')} />
      </SettingsCard>

      {NOSEI_KEILIM_SECTIONS.map(({ sefer, title }) => (
        <SettingsCard rtl={false} key={sefer} title={title}>
          <NoseiKeilimSettings sefer={sefer} />
        </SettingsCard>
      ))}

      <SettingsCard rtl={false} title="Data">
        <DataSettings />
      </SettingsCard>

      <SettingsCard rtl={false}>
        <ListRow
          title="About & sources"
          showChevron
          onPress={() => router.push('/settings/about')}
        />
        <ListRow
          title="Privacy policy"
          showChevron
          isLast
          onPress={() => router.push('/settings/privacy')}
        />
      </SettingsCard>

      <Text variant="detail">Version {Constants.expoConfig?.version ?? '—'}</Text>
    </PageLayout>
  )
}
