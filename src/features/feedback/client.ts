/**
 * Client for the shared BeezyWorks feedback endpoint (`POST /api/feedback` on
 * the Accounts service; see BeezyWorksAccounts' README). Self-contained: no
 * app imports, so it can be copied to another app (or promoted to a package)
 * as is. Fetch, storage, the token and the device metadata are injected.
 *
 * A report that can't be sent (offline, server down) waits in an outbox and
 * goes on the next `flush()`; the client id it was given makes the retry
 * idempotent on the server.
 */

export interface FeedbackReport {
  /** A short slug the app chooses: 'definition', 'text', 'bug', 'idea', 'other'. */
  kind: string
  message: string
  /** Where the user was and anything else pertinent (JSON, ≤ 16 KB). */
  context?: unknown
  /** Optional email or name, for a reply. */
  contact?: string
}

export interface FeedbackMeta {
  appVersion?: string
  platform?: string
  locale?: string
}

/** AsyncStorage-compatible. */
export interface FeedbackStorage {
  getItem(key: string): Promise<string | null>
  setItem(key: string, value: string): Promise<void>
}

export interface FeedbackClientOptions {
  /** e.g. https://auth.baderech.app */
  baseUrl: string
  /** The app's namespace on the server: 'limud', 'siddur', ... */
  app: string
  /** The signed-in bearer, if any; the server attaches the user. */
  getToken?: () => Promise<string | null>
  meta?: () => FeedbackMeta
  /** Holds unsent reports. Without it, a failed send is just an error. */
  storage?: FeedbackStorage
  fetch?: typeof fetch
}

export type SubmitResult =
  /** The server has it. */
  | { status: 'sent'; id: string }
  /** No connection: saved, sent on the next flush. */
  | { status: 'queued'; id: string }

/** The server refused the report (bad input, rate limit); retrying won't help. */
export class FeedbackRejectedError extends Error {
  constructor(
    public readonly httpStatus: number,
    message: string,
  ) {
    super(message)
    this.name = 'FeedbackRejectedError'
  }
}

interface Pending {
  id: string
  body: Record<string, unknown>
  queuedAt: number
}

const OUTBOX_MAX = 20
/** Unsent reports older than this are dropped. */
const OUTBOX_TTL = 30 * 24 * 60 * 60 * 1000

export const newReportId = () => {
  const bytes = new Uint8Array(16)
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) crypto.getRandomValues(bytes)
  else for (let i = 0; i < 16; i++) bytes[i] = Math.floor(Math.random() * 256)
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

export function createFeedbackClient(options: FeedbackClientOptions) {
  const { app, getToken, meta, storage } = options
  const baseUrl = options.baseUrl.replace(/\/$/, '')
  const fetchImpl = options.fetch ?? ((input, init) => fetch(input, init))
  const outboxKey = `beezyworks-feedback-outbox:${app}`

  const readOutbox = async (): Promise<Pending[]> => {
    if (!storage) return []
    try {
      const raw = await storage.getItem(outboxKey)
      const list = raw ? (JSON.parse(raw) as Pending[]) : []
      return Array.isArray(list) ? list.filter((p) => Date.now() - p.queuedAt < OUTBOX_TTL) : []
    } catch {
      return []
    }
  }
  const writeOutbox = async (list: Pending[]) => {
    try {
      await storage?.setItem(outboxKey, JSON.stringify(list.slice(-OUTBOX_MAX)))
    } catch {
      // Storage unavailable: the report is lost, as without an outbox.
    }
  }

  /** 'sent' | 'retry' (no answer or 5xx) — throws FeedbackRejectedError on a 4xx. */
  const post = async (body: Record<string, unknown>): Promise<'sent' | 'retry'> => {
    const headers: Record<string, string> = { 'content-type': 'application/json' }
    const token = await getToken?.().catch(() => null)
    if (token) headers.authorization = `Bearer ${token}`
    let res: Response
    try {
      res = await fetchImpl(`${baseUrl}/api/feedback`, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
        credentials: 'omit',
      })
    } catch {
      return 'retry'
    }
    if (res.ok) return 'sent'
    if (res.status >= 500) return 'retry'
    if (res.status === 429)
      throw new FeedbackRejectedError(429, 'Too many reports; please try again later.')
    const text = await res.text().catch(() => '')
    let message = `Request failed (${res.status})`
    try {
      const parsed = JSON.parse(text)
      if (parsed && typeof parsed.error === 'string') message = parsed.error
    } catch {
      // not JSON
    }
    throw new FeedbackRejectedError(res.status, message)
  }

  let flushing: Promise<number> | null = null

  return {
    /** Sends the report; queues it when there's no connection. Throws
     * FeedbackRejectedError when the server refuses it. */
    async submit(report: FeedbackReport): Promise<SubmitResult> {
      const id = newReportId()
      const body: Record<string, unknown> = {
        id,
        app,
        kind: report.kind,
        message: report.message.trim(),
        ...(report.context !== undefined && { context: report.context }),
        ...(report.contact?.trim() && { contact: report.contact.trim() }),
        ...meta?.(),
      }
      const outcome = await post(body)
      if (outcome === 'sent') return { status: 'sent', id }
      if (!storage) throw new Error('Network request failed')
      await writeOutbox([...(await readOutbox()), { id, body, queuedAt: Date.now() }])
      return { status: 'queued', id }
    },

    /** Sends whatever is waiting; returns how many went. Safe to call often
     * (app start, coming back online). */
    flush(): Promise<number> {
      if (flushing) return flushing
      flushing = (async () => {
        const pending = await readOutbox()
        if (!pending.length) return 0
        const left: Pending[] = []
        let sent = 0
        for (const p of pending) {
          try {
            if ((await post(p.body)) === 'sent') sent++
            else left.push(p)
          } catch (e) {
            // A rate limit passes; any other refusal never will.
            if (e instanceof FeedbackRejectedError && e.httpStatus === 429) left.push(p)
          }
        }
        await writeOutbox(left)
        return sent
      })().finally(() => {
        flushing = null
      })
      return flushing
    },

    /** How many reports are waiting to be sent. */
    async pendingCount(): Promise<number> {
      return (await readOutbox()).length
    },
  }
}

export type FeedbackClient = ReturnType<typeof createFeedbackClient>
