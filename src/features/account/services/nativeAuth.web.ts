// Web signs in by navigating the page (see controller.signInWithProvider), so
// none of the native flows exist here.
import type { HandoffParams } from './handoff'

export type Provider = 'google' | 'apple'
export type BrowserAuthResult = { kind: 'cancelled' } | ({ kind: 'result' } & HandoffParams)

export interface AppleCredential {
  token: string
  nonce: string
  user?: { name?: { firstName?: string; lastName?: string }; email?: string }
}

export const browserAuth = async (): Promise<BrowserAuthResult> => ({
  kind: 'cancelled',
})
export const nativeAppleAvailable = async () => false
export const appleSignIn = async (): Promise<AppleCredential | null> => null
