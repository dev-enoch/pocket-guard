import { isAddress } from '@solana/kit'

/**
 * Pull a Solana token mint out of whatever a QR code or the clipboard gave us:
 *  - a bare base58 address
 *  - a Solana Pay URI: solana:<recipient>?spl-token=<mint>&...  (the mint is what we want)
 *  - solana:<mint>
 *  - a link that contains an address, e.g. https://www.geckoterminal.com/solana/tokens/<mint>
 */
export function extractMint(raw: string): string | null {
  const text = raw.trim()
  if (!text) return null
  if (isAddress(text)) return text

  if (text.toLowerCase().startsWith('solana:')) {
    const rest = text.slice('solana:'.length)
    const [path, query = ''] = rest.split('?')
    const params = new URLSearchParams(query)
    const splToken = params.get('spl-token')
    if (splToken && isAddress(splToken)) return splToken
    const recipient = decodeURIComponent(path)
    if (isAddress(recipient)) return recipient
    return null
  }

  const candidates = text.match(/[1-9A-HJ-NP-Za-km-z]{32,44}/g) ?? []
  // Prefer the last address in a URL path (token pages put the mint last).
  for (const c of candidates.reverse()) {
    if (isAddress(c)) return c
  }
  return null
}

export function shortAddress(address: string, chars = 4): string {
  if (address.length <= chars * 2 + 1) return address
  return `${address.slice(0, chars)}…${address.slice(-chars)}`
}
