import {
  GlassIconButton,
  RtlScope,
  Screen,
  ScrollStack,
  SearchField,
  Stack,
} from '@beezyworks/design'
import { useRouter } from 'expo-router'
import React, { useMemo } from 'react'
import { useWindowDimensions } from 'react-native'

import { useHistoryStore } from '../history/store/historyStore'
import { ContinueCard } from './components/ContinueCard'
import { Shelf } from './components/Shelf'
import { ShelfMap } from './components/ShelfMap'
import { TodayCard } from './components/TodayCard'
import { yomiFor } from './yomi'

/**
 * Home, as Limud's: the search-or-go-to field with saved and settings beside
 * it; where you left off (an ink card) beside today's yomi schedules (a paper
 * card); then the shelf — a tile per chelek and the Kitzur, and the selected
 * one's hilchos.
 */
export function HomeScreen() {
  const router = useRouter()
  // Tablet and wide web: a roomier column, and every chelek at once.
  const wide = useWindowDimensions().width >= 700
  const last = useHistoryStore((s) => s.lastLocation)
  // Today's schedules; the date is read once per visit to Home.
  const today = useMemo(() => new Date(), [])
  const yomi = useMemo(() => yomiFor(today), [today])

  return (
    <Screen width={wide ? 'wide' : 'content'} edgeToEdge>
      <ScrollStack
        padding={wide ? 'xl' : 'md'}
        gap={wide ? 'xl' : 'lg'}
        keyboardShouldPersistTaps="handled"
      >
        <Stack direction="row" align="center" gap="sm">
          <Stack grow width={0}>
            <SearchField
              placeholder="Search or go to · או״ח רנג ב"
              accessibilityLabel="Search or go to a siman"
              onPress={() => router.push('/search')}
            />
          </Stack>
          <GlassIconButton
            inline
            name="bookmark-outline"
            accessibilityLabel="Saved"
            onPress={() => router.push('/saved')}
          />
          <GlassIconButton
            inline
            name="settings"
            accessibilityLabel="Settings"
            onPress={() => router.push('/settings')}
          />
        </Stack>
        <RtlScope>
          {/* Right to left: where you left off, then today's learning. */}
          <Stack direction="rowReverse" gap={wide ? 'md' : 'sm'}>
            {last ? (
              <Stack grow width={0}>
                <ContinueCard location={last} />
              </Stack>
            ) : null}
            <Stack grow width={0}>
              <TodayCard date={today} readings={yomi} />
            </Stack>
          </Stack>
        </RtlScope>
        {wide ? <ShelfMap /> : <Shelf />}
      </ScrollStack>
    </Screen>
  )
}
