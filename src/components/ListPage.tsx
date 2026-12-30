import { Screen, Stack, useScreenBottomInset } from '@beezyworks/design'
import React, { useCallback } from 'react'
import { FlatList } from 'react-native'

import { PageTop, type PageTopProps } from './PageTop'

interface ListPageProps<T> extends PageTopProps {
  /** Everything between the title and the rows. Keep it a stable element. */
  header?: React.ReactNode
  /** Shown instead of rows when `data` is empty. */
  empty?: React.ReactNode
  data: readonly T[]
  keyExtractor: (item: T) => string
  renderItem: (item: T, index: number) => React.ReactElement
}

/** Clears the home indicator after the last row. Its own component: the inset comes from the `Screen` above it. */
function BottomRoom() {
  return <Stack height={useScreenBottomInset() + 24} />
}

/** `PageLayout`'s sibling for long lists: the same top, but the rows sit in a
 * virtualized `FlatList` (a siman list has up to 697 of them). */
export function ListPage<T>({
  header,
  empty,
  data,
  keyExtractor,
  renderItem,
  ...top
}: ListPageProps<T>) {
  const render = useCallback(
    ({ item, index }: { item: T; index: number }) => (
      <Stack paddingHorizontal="md">{renderItem(item, index)}</Stack>
    ),
    [renderItem],
  )
  return (
    <Screen width="content" edgeToEdge>
      <FlatList
        data={data}
        keyExtractor={keyExtractor}
        renderItem={render}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={24}
        windowSize={9}
        ListHeaderComponent={
          <Stack padding="md" gap="lg">
            <PageTop {...top} />
            {header}
          </Stack>
        }
        ListEmptyComponent={empty ? <Stack padding="md">{empty}</Stack> : null}
        ListFooterComponent={<BottomRoom />}
      />
    </Screen>
  )
}
