import { showToast } from '../toast/toastStore'
import { useBookmarksStore } from './store/bookmarksStore'
import type { Bookmark } from './types'

/** Removes a bookmark, with a few seconds to take it back. */
export function deleteBookmark(bookmark: Bookmark) {
  const { removeBookmark, restoreBookmark } = useBookmarksStore.getState()
  removeBookmark(bookmark.id)
  showToast({
    message: 'Bookmark removed',
    actionLabel: 'Undo',
    onAction: () => restoreBookmark(bookmark),
  })
}
