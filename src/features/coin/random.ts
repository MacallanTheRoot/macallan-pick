export type CoinFace = 'heads' | 'tails'

// Both parity groups contain exactly 128 values. This function has no state.
export function drawCoinFace(): CoinFace {
  try {
    const byte = globalThis.crypto.getRandomValues(new Uint8Array(1))[0]
    return (byte & 1) === 1 ? 'heads' : 'tails'
  } catch {
    throw Error('coinUnavailable')
  }
}
