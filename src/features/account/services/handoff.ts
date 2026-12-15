export interface HandoffParams {
  /** The single-use one-time token to exchange for a session. */
  ott?: string
  /** The error code the auth service or provider flow reported. */
  error?: string
}

const pick = (params: URLSearchParams, into: HandoffParams) => {
  const ott = params.get('ott')
  const error = params.get('error')
  if (ott && !into.ott) into.ott = ott
  if (error && !into.error) into.error = error
}

/** Reads a handoff result from a callback URL. Custom-scheme returns
 * (`halachabaderech://account/callback?ott=`) carry it in the query; web returns
 * (`https://halacha.baderech.app/account/callback#ott=`) in the fragment. Both are
 * accepted so the two platforms share one parser. */
export const parseHandoffUrl = (url: string): HandoffParams => {
  const result: HandoffParams = {}
  const hashAt = url.indexOf('#')
  const beforeHash = hashAt === -1 ? url : url.slice(0, hashAt)
  const queryAt = beforeHash.indexOf('?')
  if (queryAt !== -1) pick(new URLSearchParams(beforeHash.slice(queryAt + 1)), result)
  if (hashAt !== -1) pick(new URLSearchParams(url.slice(hashAt + 1)), result)
  return result
}
