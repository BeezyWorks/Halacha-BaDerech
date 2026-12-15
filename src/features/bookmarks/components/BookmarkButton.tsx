import { IconButton, SemanticColor } from '@beezyworks/design'
import React from 'react'

import { glassIcon } from '@/components/GlassPill'
import type { SeifLocation } from '../../halacha/types'
import { useBookmarksStore, useIsBookmarked } from '../store/bookmarksStore'

/**
 * Bookmark toggle for one seif; subscribes itself, so it stays right in a
 * sheet header. `glass`: sized and tinted for a `GlassPill`.
 */
export function BookmarkButton({ location, glass }: { location: SeifLocation; glass?: boolean }) {
  const isBookmarked = useIsBookmarked(location)
  const toggleBookmark = useBookmarksStore((s) => s.toggleBookmark)
  return (
    <IconButton
      {...(glass ? glassIcon : null)}
      name={isBookmarked ? 'bookmark' : 'bookmark-outline'}
      color={
        isBookmarked
          ? SemanticColor.AccentPrimary
          : glass
            ? SemanticColor.TextAccent
            : SemanticColor.TextSecondary
      }
      accessibilityLabel={isBookmarked ? 'Remove bookmark' : 'Bookmark this seif'}
      onPress={() => toggleBookmark(location)}
    />
  )
}
