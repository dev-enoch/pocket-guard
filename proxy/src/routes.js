// The only CoinGecko calls the Pocket Guard app is allowed to make through this proxy.
// Anything that does not match one of these patterns is refused, so a leaked proxy URL
// cannot be used as a free general-purpose CoinGecko key.

// Solana addresses are base58, 32-44 characters.
const ADDR = '[1-9A-HJ-NP-Za-km-z]{32,44}'

/** @typedef {{ name: string, pattern: RegExp, query: string[], ttl: number }} Route */

/** @type {Route[]} */
export const ROUTES = [
  {
    // Price, liquidity, volume, FDV for one token
    name: 'token',
    pattern: new RegExp(`^/onchain/networks/solana/tokens/${ADDR}$`),
    query: ['include'],
    ttl: 30,
  },
  {
    // Security fields: mint/freeze authority, honeypot, holders distribution, GT score
    name: 'token-info',
    pattern: new RegExp(`^/onchain/networks/solana/tokens/${ADDR}/info$`),
    query: [],
    ttl: 300,
  },
  {
    // Top pools: liquidity, pool age, buys/sells
    name: 'token-pools',
    pattern: new RegExp(`^/onchain/networks/solana/tokens/${ADDR}/pools$`),
    query: ['page', 'sort'],
    ttl: 60,
  },
  {
    // Largest holders
    name: 'token-top-holders',
    pattern: new RegExp(`^/onchain/networks/solana/tokens/${ADDR}/top_holders$`),
    query: ['holders'],
    ttl: 300,
  },
  {
    // Recent trades across all pools
    name: 'token-trades',
    pattern: new RegExp(`^/onchain/networks/solana/tokens/${ADDR}/trades$`),
    query: ['trade_volume_in_usd_greater_than'],
    ttl: 30,
  },
  {
    // Price chart
    name: 'token-ohlcv',
    pattern: new RegExp(`^/onchain/networks/solana/tokens/${ADDR}/ohlcv/(day|hour|minute)$`),
    query: ['aggregate', 'limit', 'currency'],
    ttl: 60,
  },
  {
    // Batch price for the watchlist and alerts (comma-separated addresses)
    name: 'token-price',
    pattern: new RegExp(`^/onchain/simple/networks/solana/token_price/${ADDR}(,${ADDR}){0,29}$`),
    query: ['include_24hr_price_change', 'include_market_cap', 'include_24hr_vol'],
    ttl: 30,
  },
  {
    // USD -> NGN rate (via USDC) and SOL price
    name: 'simple-price',
    pattern: /^\/simple\/price$/,
    query: ['ids', 'vs_currencies', 'include_24hr_change'],
    ttl: 120,
  },
]

// Extra limits on simple/price so it cannot be used to pull arbitrary coins.
const SIMPLE_PRICE_IDS = new Set(['usd-coin', 'solana', 'tether'])
const SIMPLE_PRICE_VS = new Set(['usd', 'ngn'])

/**
 * @param {string} path  path after /api/v3, e.g. /onchain/networks/solana/tokens/xyz
 * @param {URLSearchParams} params
 * @returns {{ route: Route, query: URLSearchParams } | { error: string }}
 */
export function matchRoute(path, params) {
  const route = ROUTES.find((r) => r.pattern.test(path))
  if (!route) return { error: 'route_not_allowed' }
  const query = new URLSearchParams()
  for (const key of route.query) {
    const value = params.get(key)
    if (value !== null && value.length <= 200) query.set(key, value)
  }
  if (route.name === 'simple-price') {
    const ids = (query.get('ids') ?? '').split(',').filter(Boolean)
    const vs = (query.get('vs_currencies') ?? '').split(',').filter(Boolean)
    if (!ids.length || !vs.length) return { error: 'ids_and_vs_currencies_required' }
    if (!ids.every((id) => SIMPLE_PRICE_IDS.has(id))) return { error: 'coin_not_allowed' }
    if (!vs.every((v) => SIMPLE_PRICE_VS.has(v))) return { error: 'currency_not_allowed' }
  }
  return { route, query }
}
