const limit = 3500

export function encodeShare(value: unknown) {
  const bytes = new TextEncoder().encode(JSON.stringify(value))
  if (bytes.length > limit) throw Error('shareFallback')
  const token = btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
  if (token.length > limit) throw Error('shareFallback')
  return token
}

export function decodeShare(token: string): unknown {
  if (token.length > limit || !/^[A-Za-z0-9_-]+$/.test(token)) throw Error('invalidImport')
  return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(
    Uint8Array.from(atob(token.replaceAll('-', '+').replaceAll('_', '/')), (char) => char.charCodeAt(0)),
  ))
}
