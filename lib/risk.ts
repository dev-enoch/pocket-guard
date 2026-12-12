import type { Level } from '@/constants/theme'

/** Everything the verdict needs, already normalised from CoinGecko + Solana RPC. */
export interface RiskInput {
  /** From Solana RPC getAccountInfo (authoritative) or CoinGecko token info ('yes'/'no'). null = unknown */
  mintAuthorityActive: boolean | null
  freezeAuthorityActive: boolean | null
  /** CoinGecko token info is_honeypot: true / false / 'unknown' */
  honeypot: boolean | null
  /** Sum of reserve_in_usd across the token's top pools */
  liquidityUsd: number | null
  /** Age of the oldest known pool, in hours */
  oldestPoolAgeHours: number | null
  /** % of supply held by the top 10 wallets (CoinGecko holders.distribution_percentage.top_10) */
  top10HoldersPct: number | null
  /** developer_holding_percentage */
  devHoldingPct: number | null
  /** 24h buy/sell counts across top pools */
  buys24h: number | null
  sells24h: number | null
  /** 1h buy/sell counts across top pools */
  buys1h: number | null
  sells1h: number | null
  /** launchpad bonding curve still running (pump-style token not yet graduated) */
  onBondingCurve: boolean | null
  /** GeckoTerminal trust score 0-100 */
  gtScore: number | null
  gtVerified: boolean | null
}

export type CheckId =
  'honeypot' | 'mint' | 'freeze' | 'liquidity' | 'age' | 'holders' | 'dev' | 'pressure' | 'curve' | 'trust'

export interface RiskCheck {
  id: CheckId
  label: string
  level: Level
  /** Risk points this check adds to the score */
  points: number
  /** One plain sentence a non-expert can act on */
  reason: string
}

export interface RiskReport {
  /** 0 (nothing found) to 100 (avoid) */
  score: number
  level: Level
  headline: string
  checks: RiskCheck[]
  /** How many checks had real data */
  known: number
}

const pct = (n: number) => `${n.toFixed(n >= 10 ? 0 : 1)}%`
const usd = (n: number) =>
  n >= 1e6 ? `$${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `$${(n / 1e3).toFixed(1)}K` : `$${Math.round(n)}`

function unknown(id: CheckId, label: string, what: string): RiskCheck {
  return { id, label, level: 'unknown', points: 0, reason: `No data on ${what} yet — treat this as unchecked.` }
}

export function assessRisk(input: RiskInput): RiskReport {
  const checks: RiskCheck[] = []

  // 1. Honeypot — can you sell at all?
  if (input.honeypot === true) {
    checks.push({
      id: 'honeypot',
      label: 'Can you sell?',
      level: 'danger',
      points: 50,
      reason: 'Flagged as a honeypot: buyers may not be able to sell. Do not buy.',
    })
  } else if (input.honeypot === false) {
    checks.push({
      id: 'honeypot',
      label: 'Can you sell?',
      level: 'safe',
      points: 0,
      reason: 'Not flagged as a honeypot.',
    })
  } else {
    checks.push(unknown('honeypot', 'Can you sell?', 'honeypot status'))
  }

  // 2. Mint authority — can more be printed?
  if (input.mintAuthorityActive === true) {
    checks.push({
      id: 'mint',
      label: 'Can more be printed?',
      level: 'danger',
      points: 25,
      reason: 'Mint authority is still on. The creator can print new tokens at any time and dilute what you hold.',
    })
  } else if (input.mintAuthorityActive === false) {
    checks.push({
      id: 'mint',
      label: 'Can more be printed?',
      level: 'safe',
      points: 0,
      reason: 'Mint authority is revoked. Supply is fixed.',
    })
  } else {
    checks.push(unknown('mint', 'Can more be printed?', 'mint authority'))
  }

  // 3. Freeze authority — can your tokens be frozen?
  if (input.freezeAuthorityActive === true) {
    checks.push({
      id: 'freeze',
      label: 'Can your tokens be frozen?',
      level: 'danger',
      points: 25,
      reason: 'Freeze authority is still on. The creator can freeze your wallet’s tokens so you cannot sell.',
    })
  } else if (input.freezeAuthorityActive === false) {
    checks.push({
      id: 'freeze',
      label: 'Can your tokens be frozen?',
      level: 'safe',
      points: 0,
      reason: 'Freeze authority is revoked.',
    })
  } else {
    checks.push(unknown('freeze', 'Can your tokens be frozen?', 'freeze authority'))
  }

  // 4. Liquidity — can you get out without crashing the price?
  if (input.liquidityUsd !== null) {
    const l = input.liquidityUsd
    if (l < 10_000) {
      checks.push({
        id: 'liquidity',
        label: 'Liquidity',
        level: 'danger',
        points: 25,
        reason: `Only ${usd(l)} in pools. Even a small sell can crash the price, and it is easy to drain.`,
      })
    } else if (l < 100_000) {
      checks.push({
        id: 'liquidity',
        label: 'Liquidity',
        level: 'caution',
        points: 12,
        reason: `${usd(l)} in pools. Thin — keep any position small.`,
      })
    } else {
      checks.push({
        id: 'liquidity',
        label: 'Liquidity',
        level: 'safe',
        points: 0,
        reason: `${usd(l)} in pools. Deep enough for normal trades.`,
      })
    }
  } else {
    checks.push(unknown('liquidity', 'Liquidity', 'pool liquidity'))
  }

  // 5. Pool age — rug pulls cluster in the first days
  if (input.oldestPoolAgeHours !== null) {
    const h = input.oldestPoolAgeHours
    if (h < 24) {
      checks.push({
        id: 'age',
        label: 'How new is it?',
        level: 'danger',
        points: 20,
        reason: `First pool opened ${h < 1 ? 'under an hour' : `${Math.round(h)} hours`} ago. Most rug pulls happen in the first day.`,
      })
    } else if (h < 24 * 7) {
      checks.push({
        id: 'age',
        label: 'How new is it?',
        level: 'caution',
        points: 10,
        reason: `First pool opened ${Math.round(h / 24)} days ago. Still very young.`,
      })
    } else {
      checks.push({
        id: 'age',
        label: 'How new is it?',
        level: 'safe',
        points: 0,
        reason: `Trading for ${Math.round(h / 24)} days.`,
      })
    }
  } else {
    checks.push(unknown('age', 'How new is it?', 'pool age'))
  }

  // 6. Holder concentration
  if (input.top10HoldersPct !== null) {
    const t = input.top10HoldersPct
    if (t > 50) {
      checks.push({
        id: 'holders',
        label: 'Who holds it?',
        level: 'danger',
        points: 20,
        reason: `Top 10 wallets hold ${pct(t)} of supply. A few people can dump on everyone else.`,
      })
    } else if (t > 30) {
      checks.push({
        id: 'holders',
        label: 'Who holds it?',
        level: 'caution',
        points: 10,
        reason: `Top 10 wallets hold ${pct(t)} of supply (includes exchanges and pools).`,
      })
    } else {
      checks.push({
        id: 'holders',
        label: 'Who holds it?',
        level: 'safe',
        points: 0,
        reason: `Top 10 wallets hold ${pct(t)} of supply. Well spread.`,
      })
    }
  } else {
    checks.push(unknown('holders', 'Who holds it?', 'holder concentration'))
  }

  // 7. Developer bag
  if (input.devHoldingPct !== null) {
    const d = input.devHoldingPct
    if (d > 10) {
      checks.push({
        id: 'dev',
        label: 'Creator’s share',
        level: 'caution',
        points: 10,
        reason: `The creator’s wallet still holds ${pct(d)} of supply.`,
      })
    } else {
      checks.push({
        id: 'dev',
        label: 'Creator’s share',
        level: 'safe',
        points: 0,
        reason: `The creator’s wallet holds ${pct(d)} of supply.`,
      })
    }
  } else {
    checks.push(unknown('dev', 'Creator’s share', 'the creator’s holding'))
  }

  // 8. Buy/sell pressure
  const total24 = (input.buys24h ?? 0) + (input.sells24h ?? 0)
  const total1 = (input.buys1h ?? 0) + (input.sells1h ?? 0)
  if (input.buys24h !== null && input.sells24h !== null && total24 > 0) {
    const sellShare24 = (input.sells24h / total24) * 100
    const sellShare1 = total1 > 0 ? ((input.sells1h ?? 0) / total1) * 100 : null
    if (sellShare24 >= 65 || (sellShare1 !== null && total1 >= 20 && sellShare1 >= 75)) {
      const which =
        sellShare1 !== null && sellShare1 >= 75 && total1 >= 20
          ? `${pct(sellShare1)} of trades in the last hour`
          : `${pct(sellShare24)} of trades in 24h`
      checks.push({
        id: 'pressure',
        label: 'Buy or sell pressure',
        level: 'caution',
        points: 10,
        reason: `Sellers dominate: ${which} were sells.`,
      })
    } else if (total24 < 20) {
      checks.push({
        id: 'pressure',
        label: 'Buy or sell pressure',
        level: 'caution',
        points: 5,
        reason: `Only ${total24} trades in 24h. Hardly anyone is trading it.`,
      })
    } else {
      checks.push({
        id: 'pressure',
        label: 'Buy or sell pressure',
        level: 'safe',
        points: 0,
        reason: `${input.buys24h} buys vs ${input.sells24h} sells in 24h. Balanced.`,
      })
    }
  } else {
    checks.push(unknown('pressure', 'Buy or sell pressure', 'recent trades'))
  }

  // 9. Bonding curve
  if (input.onBondingCurve === true) {
    checks.push({
      id: 'curve',
      label: 'Launchpad stage',
      level: 'caution',
      points: 10,
      reason: 'Still on its launchpad bonding curve and has not graduated to a real pool.',
    })
  }

  // 10. GeckoTerminal trust score
  if (input.gtScore !== null) {
    const s = input.gtScore
    if (s < 30) {
      checks.push({
        id: 'trust',
        label: 'GeckoTerminal score',
        level: 'caution',
        points: 10,
        reason: `GT Score ${Math.round(s)}/100 — low on pool, trading and info signals.`,
      })
    } else {
      checks.push({
        id: 'trust',
        label: 'GeckoTerminal score',
        level: 'safe',
        points: 0,
        reason: `GT Score ${Math.round(s)}/100${input.gtVerified ? ', verified on GeckoTerminal' : ''}.`,
      })
    }
  }

  const known = checks.filter((c) => c.level !== 'unknown').length
  const score = Math.min(
    100,
    checks.reduce((sum, c) => sum + c.points, 0),
  )
  const hasDanger = checks.some((c) => c.level === 'danger')

  let level: Level
  let headline: string
  if (known < 3) {
    level = 'unknown'
    headline = 'Not enough data to judge this token'
  } else if (score >= 50 || input.honeypot === true) {
    level = 'danger'
    headline = 'High risk — avoid or only risk what you can lose'
  } else if (score >= 20 || hasDanger) {
    level = 'caution'
    headline = 'Be careful — read the red flags first'
  } else {
    level = 'safe'
    headline = 'No major red flags found'
  }

  return { score, level, headline, checks, known }
}
