import { describe, expect, it } from 'vitest'
import { SAMPLE_MINTS } from './sample-data'
import { parseMintAccount } from './solana-rpc'
import { buildRiskInput, holdersFrom, loadTokenReport } from './token-report'

// No EXPO_PUBLIC_PROXY_URL in tests, so the client runs in sample mode.
describe('loadTokenReport (sample mode)', () => {
  it('builds a safe report from the real BONK snapshot (12 Dec 2026)', async () => {
    const r = await loadTokenReport(SAMPLE_MINTS.BONK)
    expect(r.symbol).toBe('Bonk')
    expect(r.priceUsd).toBeCloseTo(0.000001890665499, 12)
    expect(r.priceNgn).toBeCloseTo(0.000001890665499 * (1368.16 / 0.999845), 10)
    expect(r.missing).toEqual([])
    expect(r.risk.level).toBe('safe')
    expect(r.risk.checks.find((c) => c.id === 'holders')?.level).toBe('caution')
    expect(r.holders).toHaveLength(10)
    expect(r.authoritySource).toBe('coingecko')
  })

  it('flags the sample fresh pump as high risk', async () => {
    const r = await loadTokenReport(SAMPLE_MINTS.RISKY)
    expect(r.risk.level).toBe('danger')
    const ids = r.risk.checks.filter((c) => c.level === 'danger').map((c) => c.id)
    expect(ids).toEqual(expect.arrayContaining(['mint', 'freeze', 'liquidity', 'age', 'holders']))
  })

  it('throws a readable error for unknown addresses', async () => {
    await expect(loadTokenReport('So11111111111111111111111111111111111111112')).rejects.toThrow(/no on-chain data/)
  })
})

describe('real API shape quirks', () => {
  it('reads is_honeypot / authorities as yes|no|unknown strings', () => {
    const i = buildRiskInput(
      { address: 'x', name: 'x', symbol: 'x', is_honeypot: 'yes', mint_authority: 'no', freeze_authority: 'yes' },
      [],
      null,
      null,
    )
    expect(i.honeypot).toBe(true)
    expect(i.mintAuthorityActive).toBe(false)
    expect(i.freezeAuthorityActive).toBe(true)
    expect(buildRiskInput({ address: 'x', name: 'x', symbol: 'x', is_honeypot: 'unknown' }, [], null, null).honeypot).toBeNull()
  })
  it('treats top_holders { data: [] } as no holder data instead of crashing', () => {
    expect(holdersFrom({ data: [] })).toEqual([])
    expect(holdersFrom(null)).toEqual([])
  })
  it('uses launchpad_details from the token endpoint when info lacks it', () => {
    const i = buildRiskInput(null, [], null, null, { completed: false })
    expect(i.onBondingCurve).toBe(true)
  })
})

describe('parseMintAccount', () => {
  it('reads authorities from a jsonParsed mint', () => {
    const r = parseMintAccount({
      data: {
        program: 'spl-token',
        parsed: { type: 'mint', info: { mintAuthority: null, freezeAuthority: 'Abc', supply: '1', decimals: 6 } },
      },
    })
    expect(r).toEqual({ mintAuthority: null, freezeAuthority: 'Abc', supply: '1', decimals: 6, program: 'spl-token' })
  })
  it('rejects non-mint accounts', () =>
    expect(parseMintAccount({ data: { parsed: { type: 'account', info: {} } } })).toBeNull())
})
