// Thin typed client for the CoinGecko endpoints Pocket Guard uses, always via the proxy.
// Shapes follow https://docs.coingecko.com/reference (onchain / GeckoTerminal endpoints).

import { Config } from './config'
import { sampleResponse } from './sample-data'

export interface CgTokenAttributes {
  address: string
  name: string
  symbol: string
  decimals?: number
  image_url?: string | null
  coingecko_coin_id?: string | null
  price_usd?: string | null
  fdv_usd?: string | null
  market_cap_usd?: string | null
  total_reserve_in_usd?: string | null
  volume_usd?: { h24?: string | null } | null
  launchpad_details?: CgTokenInfoAttributes['launchpad_details']
}

export interface CgTokenInfoAttributes {
  address: string
  name: string
  symbol: string
  image_url?: string | null
  gt_score?: number | null
  gt_verified?: boolean | null
  holders?: { count?: number | null; distribution_percentage?: Record<string, string> | null; last_updated?: string | null } | null
  gt_score_details?: Record<string, number> | null
  mint_authority?: string | null
  freeze_authority?: string | null
  /** Real API returns 'yes' | 'no' | 'unknown' (strings); booleans tolerated. */
  is_honeypot?: 'yes' | 'no' | 'unknown' | boolean | null
  developer_holding_percentage?: string | null
  launchpad_details?: {
    completed?: boolean | null
    graduation_percentage?: number | null
    migrated_destination_pool_address?: string | null
  } | null
  websites?: string[]
  twitter_handle?: string | null
}

type TxWindow = { buys?: number; sells?: number; buyers?: number; sellers?: number }
export interface CgPoolAttributes {
  address: string
  name: string
  pool_created_at?: string | null
  reserve_in_usd?: string | null
  base_token_price_usd?: string | null
  price_change_percentage?: { h1?: string; h24?: string } | null
  transactions?: { h1?: TxWindow; h24?: TxWindow } | null
  volume_usd?: { h24?: string } | null
}

export interface CgHolder {
  rank: number
  address: string
  label: string | null
  percentage: string
  value?: string
}

export interface CgTrade {
  attributes: {
    kind: 'buy' | 'sell'
    pool_dex?: string
    volume_in_usd: string
    block_timestamp: string
    tx_from_address?: string
  }
}

export type CgSimplePrice = Record<string, Record<string, number>>
export type CgOnchainPrice = {
  data: { attributes: { token_prices: Record<string, string>; h24_price_change_percentage?: Record<string, string> } }
}

export class CoinGeckoError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message)
  }
}

async function get<T>(path: string, query: Record<string, string | number | boolean> = {}): Promise<T> {
  const qs = new URLSearchParams(Object.entries(query).map(([k, v]) => [k, String(v)])).toString()
  const full = `${path}${qs ? `?${qs}` : ''}`
  if (Config.sampleMode) {
    const sample = sampleResponse(full)
    if (sample === undefined) throw new CoinGeckoError(404, 'No sample data for this token')
    return sample as T
  }
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 15_000)
  try {
    const res = await fetch(`${Config.proxyUrl}/api/v3${full}`, { signal: controller.signal })
    if (!res.ok) {
      const body = await res.text().catch(() => '')
      throw new CoinGeckoError(res.status, body.slice(0, 200) || `HTTP ${res.status}`)
    }
    return (await res.json()) as T
  } finally {
    clearTimeout(timer)
  }
}

const tokenPath = (mint: string) => `/onchain/networks/solana/tokens/${mint}`

export const coingecko = {
  token: (mint: string) => get<{ data: { attributes: CgTokenAttributes } }>(tokenPath(mint)),
  tokenInfo: (mint: string) => get<{ data: { attributes: CgTokenInfoAttributes } }>(`${tokenPath(mint)}/info`),
  tokenPools: (mint: string) => get<{ data: { attributes: CgPoolAttributes }[] }>(`${tokenPath(mint)}/pools`),
  // Returns { data: [] } (not an object) when CoinGecko has no holder data, e.g. fresh pump.fun tokens.
  topHolders: (mint: string, holders = 10) =>
    get<{ data: { attributes?: { holders?: CgHolder[] } } | [] }>(`${tokenPath(mint)}/top_holders`, { holders }),
  trades: (mint: string) => get<{ data: CgTrade[] }>(`${tokenPath(mint)}/trades`),
  ohlcv: (mint: string, timeframe: 'day' | 'hour' | 'minute', aggregate: number, limit: number) =>
    get<{ data: { attributes: { ohlcv_list: number[][] } } }>(`${tokenPath(mint)}/ohlcv/${timeframe}`, {
      aggregate,
      limit,
      currency: 'usd',
    }),
  tokenPrices: (mints: string[]) =>
    get<CgOnchainPrice>(`/onchain/simple/networks/solana/token_price/${mints.join(',')}`, {
      include_24hr_price_change: true,
    }),
  /** NGN per 1 USD, using USDC as the dollar proxy; also SOL price. */
  fx: () => get<CgSimplePrice>('/simple/price', { ids: 'usd-coin,solana', vs_currencies: 'usd,ngn' }),
}
