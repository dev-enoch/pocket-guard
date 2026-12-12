import { describe, expect, it } from 'vitest'
import { dueAlerts, extractSignature, ownershipMessage, PriceAlert } from './watchlist'

describe('ownership proof', () => {
  it('message names the wallet, nonce and says it costs nothing', () => {
    const m = ownershipMessage('Wa11et', 'abc123', new Date('2026-12-12T12:00:00Z'))
    expect(m).toContain('Wallet: Wa11et')
    expect(m).toContain('Nonce: abc123')
    expect(m).toMatch(/does not send a transaction/)
  })
  it('extracts the signature from both MWA result shapes', () => {
    const msg = new Uint8Array([1, 2, 3])
    const sig = new Uint8Array(64).fill(9)
    expect(extractSignature(sig, msg)).toEqual(sig)
    const combined = new Uint8Array([...msg, ...sig])
    expect(extractSignature(combined, msg)).toEqual(sig)
  })
})

describe('dueAlerts', () => {
  const a = (id: string, direction: 'above' | 'below', priceUsd: number, firedAt?: number): PriceAlert => ({
    id,
    mint: 'M',
    symbol: 'X',
    direction,
    priceUsd,
    createdAt: 0,
    firedAt,
  })
  it('fires crossings only, once', () => {
    const alerts = [a('1', 'above', 2), a('2', 'below', 1), a('3', 'above', 1.5, 123), a('4', 'below', 0.5)]
    expect(dueAlerts(alerts, { M: 2.1 }).map((x) => x.id)).toEqual(['1'])
    expect(dueAlerts(alerts, { M: 0.9 }).map((x) => x.id)).toEqual(['2'])
    expect(dueAlerts(alerts, {})).toEqual([])
  })
})
