import { describe, expect, it } from 'vitest'
import { SAMPLE_MINTS } from './sample-data'
import { parseMintAccount } from './solana-rpc'
import { loadTokenReport } from './token-report'

// No EXPO_PUBLIC_PROXY_URL in tests, so the client runs in sample mode.
describe('loadTokenReport (sample mode)', () => {
  it('builds a safe report for the sample blue-chip', async () => {
    const r = await loadTokenReport(SAMPLE_MINTS.BONK)
    expect(r.symbol).toBe('BONK')
    expect(r.priceNgn).toBeCloseTo(0.0000214 * 1460, 8)
    expect(r.risk.level).toBe('safe')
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
