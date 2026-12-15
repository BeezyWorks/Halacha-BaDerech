import { createFeedbackClient, FeedbackRejectedError, type FeedbackStorage } from '../client'

const memory = (): FeedbackStorage & { data: Map<string, string> } => {
  const data = new Map<string, string>()
  return {
    data,
    getItem: async (k) => data.get(k) ?? null,
    setItem: async (k, v) => {
      data.set(k, v)
    },
  }
}

const ok = () => new Response(JSON.stringify({ id: 'x' }), { status: 201 })

describe('feedback client', () => {
  it('posts the report with app, meta and the bearer', async () => {
    const fetch = jest.fn(async () => ok())
    const client = createFeedbackClient({
      baseUrl: 'https://auth.test/',
      app: 'limud',
      fetch,
      getToken: async () => 'tok',
      meta: () => ({ appVersion: '1.0', platform: 'ios 18' }),
    })
    const r = await client.submit({
      kind: 'definition',
      message: '  wrong  ',
      context: { amud: '2a' },
      contact: ' ',
    })
    expect(r.status).toBe('sent')
    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('https://auth.test/api/feedback')
    expect((init.headers as Record<string, string>).authorization).toBe('Bearer tok')
    const body = JSON.parse(init.body as string)
    expect(body).toMatchObject({
      id: r.id,
      app: 'limud',
      kind: 'definition',
      message: 'wrong',
      context: { amud: '2a' },
      appVersion: '1.0',
    })
    expect(body).not.toHaveProperty('contact')
  })

  it('queues when offline and sends the same id on flush', async () => {
    const storage = memory()
    let online = false
    const fetch = jest.fn(async () => {
      if (!online) throw new TypeError('Network request failed')
      return ok()
    })
    const client = createFeedbackClient({
      baseUrl: 'https://auth.test',
      app: 'limud',
      fetch,
      storage,
    })
    const r = await client.submit({ kind: 'bug', message: 'crash' })
    expect(r.status).toBe('queued')
    expect(await client.pendingCount()).toBe(1)

    expect(await client.flush()).toBe(0)
    online = true
    expect(await client.flush()).toBe(1)
    expect(await client.pendingCount()).toBe(0)
    const last = JSON.parse(
      (fetch.mock.calls.at(-1) as unknown as [string, RequestInit])[1].body as string,
    )
    expect(last.id).toBe(r.id)
  })

  it('queues on a 5xx, throws on a 4xx, and drops refused reports from the outbox', async () => {
    const storage = memory()
    const fetch = jest.fn(async () => new Response('', { status: 503 }))
    const client = createFeedbackClient({
      baseUrl: 'https://auth.test',
      app: 'limud',
      fetch,
      storage,
    })
    expect((await client.submit({ kind: 'bug', message: 'x' })).status).toBe('queued')

    fetch.mockImplementation(
      async () => new Response(JSON.stringify({ error: 'invalid kind' }), { status: 400 }),
    )
    await expect(client.submit({ kind: 'BAD', message: 'x' })).rejects.toThrow(
      FeedbackRejectedError,
    )
    expect(await client.flush()).toBe(0)
    expect(await client.pendingCount()).toBe(0)
  })

  it('without storage, a failed send is an error', async () => {
    const client = createFeedbackClient({
      baseUrl: 'https://auth.test',
      app: 'limud',
      fetch: async () => {
        throw new TypeError('offline')
      },
    })
    await expect(client.submit({ kind: 'bug', message: 'x' })).rejects.toThrow()
  })
})
