import { AUTH_URL, DATA_NAMESPACE } from './config'
import type { TokenStorage } from './tokenStorage'

/** The server answered with an error. `code` is Better Auth's error code. */
export class AccountApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string | undefined,
    message: string,
    /** The body of a 409, so a writer can take the server's record. */
    public readonly body?: unknown,
  ) {
    super(message)
    this.name = 'AccountApiError'
  }
}

/** The request never got an answer (offline, DNS, CORS). */
export class AccountNetworkError extends Error {
  constructor(cause?: unknown) {
    super('Network request failed')
    this.name = 'AccountNetworkError'
    this.cause = cause
  }
}

export interface AccountUser {
  id: string
  name: string
  email: string
  image?: string | null
  emailVerified?: boolean
}

export interface DataRecord {
  namespace: string
  revision: number
  updatedAt: number | null
  data: unknown
}

/** A PUT lost to a newer revision: the server's current record. */
export class RevisionConflictError extends Error {
  constructor(public readonly record: DataRecord) {
    super('Revision conflict')
    this.name = 'RevisionConflictError'
  }
}

export interface AccountApi {
  signUpEmail(input: {
    name: string
    email: string
    password: string
    callbackURL?: string
  }): Promise<void>
  /** Signs in and stores the bearer token. */
  signInEmail(input: { email: string; password: string }): Promise<AccountUser>
  /** Signs in with a native Apple identity token (iOS) and stores the
   * bearer. `nonce` is the raw value whose SHA-256 Apple was given. */
  signInWithAppleToken(input: {
    token: string
    nonce: string
    user?: { name?: { firstName?: string; lastName?: string }; email?: string }
  }): Promise<AccountUser>
  /** Exchanges a handoff one-time token for a session; stores the bearer. */
  verifyOneTimeToken(token: string): Promise<AccountUser>
  /** The signed-in user, or null when there is no (valid) session. */
  getSession(): Promise<AccountUser | null>
  signOut(): Promise<void>
  requestPasswordReset(input: { email: string; redirectTo: string }): Promise<void>
  /** True when the account has an email + password (not only social). */
  hasPassword(): Promise<boolean>
  updateName(name: string): Promise<void>
  deleteUser(input: { password?: string }): Promise<void>
  getData(namespace?: string): Promise<DataRecord>
  /** Throws RevisionConflictError on a stale `baseRevision`. */
  putData(data: unknown, baseRevision: number, namespace?: string): Promise<DataRecord>
}

export interface AccountApiDeps {
  baseUrl?: string
  fetch?: typeof fetch
  tokens: TokenStorage
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null

export const createAccountApi = ({
  baseUrl = AUTH_URL,
  fetch: fetchImpl = (input, init) => fetch(input, init),
  tokens,
}: AccountApiDeps): AccountApi => {
  const request = async (
    path: string,
    init: { method?: string; body?: unknown } = {},
  ): Promise<{ status: number; body: unknown; token: string | null }> => {
    const headers: Record<string, string> = {}
    const bearer = await tokens.get()
    if (bearer) headers.authorization = `Bearer ${bearer}`
    if (init.body !== undefined) headers['content-type'] = 'application/json'
    let response: Response
    try {
      response = await fetchImpl(`${baseUrl}${path}`, {
        method: init.method ?? (init.body !== undefined ? 'POST' : 'GET'),
        headers,
        body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
        // Authentication is by bearer token only; cross-site cookies are
        // third-party on the web and never relied on.
        credentials: 'omit',
      })
    } catch (error) {
      throw new AccountNetworkError(error)
    }
    const text = await response.text().catch(() => '')
    let body: unknown = null
    if (text) {
      try {
        body = JSON.parse(text)
      } catch {
        body = text
      }
    }
    return {
      status: response.status,
      body,
      token: response.headers.get('set-auth-token'),
    }
  }

  const fail = (status: number, body: unknown): never => {
    const code = isObject(body) && typeof body.code === 'string' ? body.code : undefined
    const message =
      isObject(body) && typeof body.message === 'string'
        ? body.message
        : isObject(body) && typeof body.error === 'string'
          ? body.error
          : `Request failed (${status})`
    throw new AccountApiError(status, code, message, body)
  }

  const ok = async (path: string, init?: { method?: string; body?: unknown }) => {
    const res = await request(path, init)
    if (res.status < 200 || res.status >= 300) fail(res.status, res.body)
    return res
  }

  const storeToken = async (token: string | null) => {
    if (token) await tokens.set(token)
  }

  const userOf = (body: unknown): AccountUser => {
    const user = isObject(body) ? body.user : undefined
    if (!isObject(user) || typeof user.id !== 'string')
      throw new AccountApiError(500, undefined, 'Malformed user response')
    return user as unknown as AccountUser
  }

  const asRecord = (body: unknown): DataRecord => {
    if (!isObject(body) || typeof body.revision !== 'number')
      throw new AccountApiError(500, undefined, 'Malformed data response')
    return body as unknown as DataRecord
  }

  return {
    signUpEmail: async (input) => {
      await ok('/api/auth/sign-up/email', { body: input })
    },
    signInEmail: async (input) => {
      const res = await ok('/api/auth/sign-in/email', { body: input })
      await storeToken(res.token)
      return userOf(res.body)
    },
    signInWithAppleToken: async ({ token, nonce, user }) => {
      const res = await ok('/api/auth/sign-in/social', {
        body: {
          provider: 'apple',
          idToken: { token, nonce, ...(user && { user }) },
        },
      })
      if (!res.token) throw new AccountApiError(500, undefined, 'No session token returned')
      await tokens.set(res.token)
      return userOf(res.body)
    },
    verifyOneTimeToken: async (token) => {
      // The sent bearer (if any) is irrelevant; the response header carries
      // the new session's signed token. `session.token` in the body is the
      // raw, unsigned one and does not work as a bearer.
      const res = await ok('/api/auth/one-time-token/verify', {
        body: { token },
      })
      if (!res.token) throw new AccountApiError(500, undefined, 'No session token returned')
      await tokens.set(res.token)
      return userOf(res.body)
    },
    getSession: async () => {
      if (!(await tokens.get())) return null
      const res = await request('/api/auth/get-session')
      if (res.status === 401) return null
      if (res.status < 200 || res.status >= 300) fail(res.status, res.body)
      if (!isObject(res.body) || !isObject(res.body.user)) return null
      // A rotated token arrives in the header.
      await storeToken(res.token)
      return res.body.user as unknown as AccountUser
    },
    signOut: async () => {
      await request('/api/auth/sign-out', { body: {} })
    },
    requestPasswordReset: async (input) => {
      await ok('/api/auth/request-password-reset', { body: input })
    },
    hasPassword: async () => {
      const res = await ok('/api/auth/list-accounts')
      return (
        Array.isArray(res.body) &&
        res.body.some((a) => isObject(a) && a.providerId === 'credential')
      )
    },
    updateName: async (name) => {
      await ok('/api/auth/update-user', { body: { name } })
    },
    deleteUser: async ({ password }) => {
      await ok('/api/auth/delete-user', {
        body: password ? { password } : {},
      })
    },
    getData: async (namespace = DATA_NAMESPACE) =>
      asRecord((await ok(`/api/data/${namespace}`)).body),
    putData: async (data, baseRevision, namespace = DATA_NAMESPACE) => {
      const res = await request(`/api/data/${namespace}`, {
        method: 'PUT',
        body: { data, baseRevision },
      })
      if (res.status === 409) throw new RevisionConflictError(asRecord(res.body))
      if (res.status < 200 || res.status >= 300) fail(res.status, res.body)
      return asRecord(res.body)
    },
  }
}
