import { Platform } from 'react-native'
import * as AppleAuthentication from 'expo-apple-authentication'
import * as Crypto from 'expo-crypto'
import * as WebBrowser from 'expo-web-browser'
import { AUTH_URL, NATIVE_CALLBACK_URL } from './config'
import { HandoffParams, parseHandoffUrl } from './handoff'

export type Provider = 'google' | 'apple'

/** What the in-app browser sign-in came back with. `cancelled` is the user
 * closing the sheet, which is not an error. */
export type BrowserAuthResult = { kind: 'cancelled' } | ({ kind: 'result' } & HandoffParams)

/** Opens the auth service's first-party provider start page in an
 * ASWebAuthenticationSession / Custom Tab and waits for the app's callback. */
export const browserAuth = async (provider: Provider): Promise<BrowserAuthResult> => {
  const url = `${AUTH_URL}/start/${provider}?return=${encodeURIComponent(NATIVE_CALLBACK_URL)}`
  const result = await WebBrowser.openAuthSessionAsync(url, NATIVE_CALLBACK_URL)
  if (result.type !== 'success') return { kind: 'cancelled' }
  return { kind: 'result', ...parseHandoffUrl(result.url) }
}

/** True where the system Sign in with Apple sheet exists (iOS only). */
export const nativeAppleAvailable = async (): Promise<boolean> => {
  if (Platform.OS !== 'ios') return false
  try {
    return await AppleAuthentication.isAvailableAsync()
  } catch {
    return false
  }
}

export interface AppleCredential {
  token: string
  /** The raw nonce; Apple was given its SHA-256. */
  nonce: string
  /** Only present on the first sign-in for this Apple ID and app. */
  user?: { name?: { firstName?: string; lastName?: string }; email?: string }
}

/** Shows the Apple sheet. Resolves null when the user cancels. */
export const appleSignIn = async (): Promise<AppleCredential | null> => {
  const nonce = Crypto.randomUUID()
  const hashed = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, nonce)
  try {
    const credential = await AppleAuthentication.signInAsync({
      requestedScopes: [
        AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
        AppleAuthentication.AppleAuthenticationScope.EMAIL,
      ],
      nonce: hashed,
    })
    if (!credential.identityToken) throw new Error('No identity token')
    const { fullName, email } = credential
    const hasName = !!(fullName?.givenName || fullName?.familyName)
    return {
      token: credential.identityToken,
      nonce,
      user:
        hasName || email
          ? {
              ...(hasName && {
                name: {
                  firstName: fullName?.givenName ?? undefined,
                  lastName: fullName?.familyName ?? undefined,
                },
              }),
              ...(email && { email }),
            }
          : undefined,
    }
  } catch (error) {
    if ((error as { code?: string }).code === 'ERR_REQUEST_CANCELED') return null
    throw error
  }
}
