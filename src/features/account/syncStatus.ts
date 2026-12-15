import type { SyncState } from './services/sync'

/** The one quiet line the account card shows for each sync state. */
export const SYNC_STATUS: Record<
  SyncState,
  { label: string; tone: 'neutral' | 'success' | 'warning' }
> = {
  idle: { label: 'Syncing…', tone: 'neutral' },
  syncing: { label: 'Syncing…', tone: 'neutral' },
  synced: { label: 'Synced', tone: 'success' },
  offline: { label: 'Will sync when online', tone: 'neutral' },
  paused: { label: 'Update the app to keep syncing', tone: 'warning' },
}
