import { AccountApiError, AccountNetworkError } from './api'

export const SOCIAL_FAILED = 'Sign-in did not complete. Please try again.'

/** A user-facing message for anything the account API throws. */
export function accountErrorMessage(error: unknown): string {
  if (error instanceof AccountNetworkError)
    return 'Could not reach the server. Check your connection and try again.'
  if (error instanceof AccountApiError) {
    switch (error.code) {
      case 'INVALID_EMAIL_OR_PASSWORD':
      case 'INVALID_PASSWORD':
        return 'Incorrect email or password.'
      case 'EMAIL_NOT_VERIFIED':
        return 'Verify your email first. We sent you a link.'
      case 'USER_ALREADY_EXISTS':
      case 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL':
        return 'An account with this email already exists.'
      case 'PASSWORD_TOO_SHORT':
        return 'That password is too short.'
      case 'SESSION_EXPIRED':
        return 'For security, sign in again and retry.'
      case 'INVALID_EMAIL':
        return 'Enter a valid email address.'
    }
    if (error.status === 429) return 'Too many attempts. Please wait a moment and try again.'
  }
  return 'Something went wrong. Please try again.'
}
