// Wallet-tied watchlist and alerts. Unlocking requires the wallet to sign a short
// ownership message (Mobile Wallet Adapter signMessages). The proof is stored per wallet.
import AsyncStorage from '@react-native-async-storage/async-storage'
import { getPublicKeyFromAddress, signatureBytes, verifySignature, address as toAddress } from '@solana/kit'

export interface WatchItem {
  mint: string
  symbol: string
  name: string
  addedAt: number
  /** Last verdict level when added/refreshed */
  level?: string
  lastPriceUsd?: number | null
}

export interface PriceAlert {
  id: string
  mint: string
  symbol: string
  direction: 'above' | 'below'
  priceUsd: number
  createdAt: number
  firedAt?: number
}

export interface OwnershipProof {
  wallet: string
  message: string
  signatureHex: string
  signedAt: number
  /** true if verified with ed25519 on device; false if the runtime lacks Ed25519 WebCrypto */
  verified: boolean
}

const key = (wallet: string, kind: 'watch' | 'alerts' | 'proof') => `pocket-guard:${kind}:${wallet}`

export function ownershipMessage(wallet: string, nonce: string, issuedAt: Date): string {
  return [
    'Pocket Guard',
    'Sign to prove you own this wallet and unlock your watchlist.',
    'This does not send a transaction or cost any SOL.',
    '',
    `Wallet: ${wallet}`,
    `Nonce: ${nonce}`,
    `Issued: ${issuedAt.toISOString()}`,
  ].join('\n')
}

export function randomNonce(): string {
  const bytes = new Uint8Array(12)
  for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256)
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

/** MWA wallets return either the 64-byte signature or message||signature. */
export function extractSignature(signed: Uint8Array, message: Uint8Array): Uint8Array {
  if (signed.length === 64) return signed
  if (signed.length === message.length + 64) return signed.slice(message.length)
  return signed.slice(-64)
}

export async function verifyOwnership(wallet: string, message: Uint8Array, signature: Uint8Array): Promise<boolean> {
  try {
    const publicKey = await getPublicKeyFromAddress(toAddress(wallet))
    return await verifySignature(publicKey, signatureBytes(signature), message)
  } catch {
    // Hermes may not ship Ed25519 WebCrypto; the wallet still produced the signature.
    return false
  }
}

const toHex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')

async function readJson<T>(k: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(k)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

export const store = {
  async proof(wallet: string) {
    return readJson<OwnershipProof | null>(key(wallet, 'proof'), null)
  },
  async saveProof(wallet: string, message: string, signature: Uint8Array, verified: boolean) {
    const proof: OwnershipProof = { wallet, message, signatureHex: toHex(signature), signedAt: Date.now(), verified }
    await AsyncStorage.setItem(key(wallet, 'proof'), JSON.stringify(proof))
    return proof
  },
  async clearProof(wallet: string) {
    await AsyncStorage.removeItem(key(wallet, 'proof'))
  },
  async watchlist(wallet: string) {
    return readJson<WatchItem[]>(key(wallet, 'watch'), [])
  },
  async setWatchlist(wallet: string, items: WatchItem[]) {
    await AsyncStorage.setItem(key(wallet, 'watch'), JSON.stringify(items))
  },
  async alerts(wallet: string) {
    return readJson<PriceAlert[]>(key(wallet, 'alerts'), [])
  },
  async setAlerts(wallet: string, items: PriceAlert[]) {
    await AsyncStorage.setItem(key(wallet, 'alerts'), JSON.stringify(items))
  },
}

/** Last connected wallet, so the background task knows whose alerts to check. */
export const ACTIVE_WALLET_KEY = 'pocket-guard:active-wallet'

/** Pure: which alerts fire for these prices. */
export function dueAlerts(alerts: PriceAlert[], prices: Record<string, number>): PriceAlert[] {
  return alerts.filter((a) => {
    if (a.firedAt) return false
    const p = prices[a.mint]
    if (p === undefined || !Number.isFinite(p)) return false
    return a.direction === 'above' ? p >= a.priceUsd : p <= a.priceUsd
  })
}
