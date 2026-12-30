import { create } from 'zustand'

export interface Toast {
  message: string
  actionLabel?: string
  onAction?: () => void
}

interface ToastState {
  toast: Toast | null
  /** Bumps with each toast, so a repeated one restarts the timer. */
  n: number
  show: (toast: Toast) => void
  hide: () => void
}

/** The one passing message at the bottom of the app ("Note deleted · Undo"). */
export const useToastStore = create<ToastState>()((set) => ({
  toast: null,
  n: 0,
  show: (toast) => set((s) => ({ toast, n: s.n + 1 })),
  hide: () => set({ toast: null }),
}))

export const showToast = (toast: Toast) => useToastStore.getState().show(toast)
