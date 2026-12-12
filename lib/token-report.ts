// Combines every source into one TokenReport the screens render.
import { CgHolder, CgPoolAttributes, CgTokenAttributes, CgTokenInfoAttributes, CgTrade, coingecko } from './coingecko'
import { toNumber } from './format'
import { assessRisk, RiskInput, RiskReport } from './risk'
import { fetchMintAuthorities, MintAuthorities } from './solana-rpc'

export interface TokenReport {
  mint: string
  name: string
  symbol: string
  imageUrl: string | null
  priceUsd: number | null
  priceNgn: number | null
  ngnPerUsd: number | null
  change24h: number | null
  fdvUsd: number | null
  liquidityUsd: number | null
  volume24hUsd: number | null
  holdersCount: number | null
  pools: CgPoolAttributes[]
  holders: CgHolder[]
  trades: CgTrade[]
  authorities: MintAuthorities | null
  /** Where the authority result came from */
  authoritySource: 'solana-rpc' | 'coingecko' | 'none'
  risk: RiskReport
  /** Parts that failed to load, shown to the user rather than hidden */
  missing: string[]
  fetchedAt: number
}

const settle = async <T>(p: Promise<T>): Promise<T | null> => {
  try {
    return await p
  } catch {
    return null
  }
}

const yesNo = (v: string | boolean | null | undefined): boolean | null =>
  v === true || v === 'yes' ? true : v === false || v === 'no' ? false : null

/** top_holders returns { data: [] } when there is no holder data; never assume an object. */
export function holdersFrom(resp: { data: { attributes?: { holders?: CgHolder[] } } | [] } | null): CgHolder[] {
  if (!resp || !resp.data || Array.isArray(resp.data)) return []
  return resp.data.attributes?.holders ?? []
}

export function buildRiskInput(
  info: CgTokenInfoAttributes | null,
  pools: CgPoolAttributes[],
  authorities: MintAuthorities | null,
  liquidityUsd: number | null,
  tokenLaunch?: CgTokenInfoAttributes['launchpad_details'],
): RiskInput {
  const ages = pools
    .map((p) => (p.pool_created_at ? (Date.now() - Date.parse(p.pool_created_at)) / 3600_000 : NaN))
    .filter((h) => Number.isFinite(h) && h >= 0)
  const sum = (pick: (p: CgPoolAttributes) => number | undefined) =>
    pools.length ? pools.reduce((s, p) => s + (pick(p) ?? 0), 0) : null
  const launch = info?.launchpad_details ?? tokenLaunch
  return {
    mintAuthorityActive: authorities ? authorities.mintAuthority !== null : yesNo(info?.mint_authority),
    freezeAuthorityActive: authorities ? authorities.freezeAuthority !== null : yesNo(info?.freeze_authority),
    honeypot: yesNo(info?.is_honeypot),
    liquidityUsd,
    oldestPoolAgeHours: ages.length ? Math.max(...ages) : null,
    top10HoldersPct: toNumber(info?.holders?.distribution_percentage?.top_10),
    devHoldingPct: toNumber(info?.developer_holding_percentage),
    buys24h: sum((p) => p.transactions?.h24?.buys),
    sells24h: sum((p) => p.transactions?.h24?.sells),
    buys1h: sum((p) => p.transactions?.h1?.buys),
    sells1h: sum((p) => p.transactions?.h1?.sells),
    onBondingCurve: launch ? launch.completed === false : null,
    gtScore: typeof info?.gt_score === 'number' ? info.gt_score : null,
    gtVerified: info?.gt_verified ?? null,
  }
}

export async function loadTokenReport(mint: string): Promise<TokenReport> {
  const [token, info, pools, holders, trades, fx, authorities] = await Promise.all([
    settle(coingecko.token(mint)),
    settle(coingecko.tokenInfo(mint)),
    settle(coingecko.tokenPools(mint)),
    settle(coingecko.topHolders(mint, 10)),
    settle(coingecko.trades(mint)),
    settle(coingecko.fx()),
    fetchMintAuthorities(mint),
  ])

  if (!token && !info && !pools) {
    throw new Error('CoinGecko has no on-chain data for this address. It may not be a token, or it has no pools yet.')
  }

  const t: Partial<CgTokenAttributes> = token?.data.attributes ?? {}
  const i: CgTokenInfoAttributes | null = info?.data.attributes ?? null
  const poolList = (pools?.data ?? []).map((p) => p.attributes)
  const usdc = fx?.['usd-coin']
  const ngnPerUsd = usdc?.ngn && usdc?.usd ? usdc.ngn / usdc.usd : null
  const priceUsd = toNumber(t.price_usd) ?? toNumber(poolList[0]?.base_token_price_usd)
  const liquidityUsd =
    toNumber(t.total_reserve_in_usd) ??
    (poolList.length ? poolList.reduce((s, p) => s + (toNumber(p.reserve_in_usd) ?? 0), 0) : null)

  const holderList = holdersFrom(holders)
  const missing: string[] = []
  if (!token) missing.push('price')
  if (!info) missing.push('token safety info')
  if (!pools) missing.push('pools')
  if (!holderList.length) missing.push('top holders')
  if (!trades) missing.push('recent trades')
  if (!fx) missing.push('naira rate')

  const risk = assessRisk(buildRiskInput(i, poolList, authorities, liquidityUsd, t.launchpad_details))

  return {
    mint,
    name: t.name ?? i?.name ?? 'Unknown token',
    symbol: t.symbol ?? i?.symbol ?? '?',
    imageUrl: t.image_url ?? i?.image_url ?? null,
    priceUsd,
    priceNgn: priceUsd !== null && ngnPerUsd !== null ? priceUsd * ngnPerUsd : null,
    ngnPerUsd,
    change24h: toNumber(poolList[0]?.price_change_percentage?.h24),
    fdvUsd: toNumber(t.fdv_usd),
    liquidityUsd,
    volume24hUsd: toNumber(t.volume_usd?.h24),
    holdersCount: i?.holders?.count ?? null,
    pools: poolList,
    holders: holderList,
    trades: trades?.data ?? [],
    authorities,
    authoritySource: authorities ? 'solana-rpc' : i?.mint_authority ? 'coingecko' : 'none',
    risk,
    missing,
    fetchedAt: Date.now(),
  }
}
