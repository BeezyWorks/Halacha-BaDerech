import { useCommentaryStore } from '../settings/store/commentaryStore'
import { usePreferencesStore } from '../settings/store/preferencesStore'

/**
 * The settings a report carries, since "the text is wrong" often depends on which works and
 * layers were on and how the text was drawn. A list of what to include, not of what to leave
 * out: a setting added later never travels with a report until it's put here. Nothing personal
 * (notes, bookmarks, history) is ever on it.
 */
export const reportSettings = (): Record<string, unknown> => {
  const p = usePreferencesStore.getState()
  const c = useCommentaryStore.getState()
  return {
    prefs: {
      theme: p.theme,
      content: p.content,
      commentaryTypeface: p.commentaryTypeface,
      english: p.english,
      nikud: p.nikud,
      workFor: p.workFor,
    },
    commentary: { enabledWorks: c.enabledWorks, remaInRashi: c.remaInRashi },
  }
}
