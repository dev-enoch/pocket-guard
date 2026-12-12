import { describe, expect, it } from 'vitest'
import { assessRisk, RiskInput } from './risk'

const base: RiskInput = {
  mintAuthorityActive: false,
  freezeAuthorityActive: false,
  honeypot: false,
  liquidityUsd: 2_500_000,
  oldestPoolAgeHours: 24 * 400,
  top10HoldersPct: 18,
  devHoldingPct: 0,
  buys24h: 5000,
  sells24h: 4800,
  buys1h: 200,
  sells1h: 190,
  onBondingCurve: false,
  gtScore: 85,
  gtVerified: true,
}

describe('assessRisk', () => {
  it('rates an established, revoked, liquid token as safe', () => {
    const r = assessRisk(base)
    expect(r.level).toBe('safe')
    expect(r.score).toBe(0)
  })

  it('flags a fresh pump with active authorities as high risk', () => {
    const r = assessRisk({
      ...base,
      mintAuthorityActive: true,
      freezeAuthorityActive: true,
      liquidityUsd: 4_000,
      oldestPoolAgeHours: 3,
      top10HoldersPct: 72,
    })
    expect(r.level).toBe('danger')
    expect(r.score).toBe(100)
    expect(r.checks.find((c) => c.id === 'mint')?.level).toBe('danger')
    expect(r.checks.find((c) => c.id === 'freeze')?.reason).toMatch(/freeze/i)
  })

  it('a honeypot is always danger even with everything else clean', () => {
    const r = assessRisk({ ...base, honeypot: true })
    expect(r.level).toBe('danger')
  })

  it('one danger flag alone is at least caution', () => {
    const r = assessRisk({ ...base, freezeAuthorityActive: true })
    expect(r.score).toBe(25)
    expect(r.level).toBe('caution')
  })

  it('says it cannot judge when almost nothing is known', () => {
    const r = assessRisk({
      mintAuthorityActive: null,
      freezeAuthorityActive: null,
      honeypot: null,
      liquidityUsd: null,
      oldestPoolAgeHours: null,
      top10HoldersPct: 40,
      devHoldingPct: null,
      buys24h: null,
      sells24h: null,
      buys1h: null,
      sells1h: null,
      onBondingCurve: null,
      gtScore: null,
      gtVerified: null,
    })
    expect(r.level).toBe('unknown')
    expect(r.checks.filter((c) => c.level === 'unknown').length).toBeGreaterThan(5)
  })

  it('detects heavy sell pressure in the last hour', () => {
    const r = assessRisk({ ...base, buys1h: 10, sells1h: 90 })
    const p = r.checks.find((c) => c.id === 'pressure')
    expect(p?.level).toBe('caution')
    expect(p?.reason).toMatch(/last hour/)
  })

  it('treats thin liquidity as caution, not danger', () => {
    const r = assessRisk({ ...base, liquidityUsd: 40_000 })
    expect(r.checks.find((c) => c.id === 'liquidity')?.level).toBe('caution')
  })
})
