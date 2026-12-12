// Clearly labelled SAMPLE data, used only when no proxy URL is configured (local dev / UI review).
// BONK is a real CoinGecko API snapshot captured 12 Dec 2026 (lib/fixtures), so shapes are exactly
// what the API returns. The "risky pump" token is illustrative only, to show every danger flag.
import bonkSnapshot from './fixtures/bonk-2026-12-12.json'

const now = Date.now()
const hoursAgo = (h: number) => new Date(now - h * 3600_000).toISOString()

export const SAMPLE_MINTS = {
  BONK: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
  RISKY: 'RiskyPumpXyZ1111111111111111111111111111pump',
}

interface SampleToken {
  name: string
  symbol: string
  price: number
  fdv: number
  liquidity: number
  poolAgeHours: number
  info: Record<string, unknown>
  tx: { h1: [number, number]; h24: [number, number] }
  change24: number
}

const TOKENS: Record<string, SampleToken> = {
  [SAMPLE_MINTS.RISKY]: {
    name: 'Moon Cat (sample)',
    symbol: 'MCAT',
    price: 0.00000391,
    fdv: 39_000,
    liquidity: 6_200,
    poolAgeHours: 5,
    change24: 412,
    tx: { h1: [40, 160], h24: [820, 1310] },
    info: {
      gt_score: 12.5,
      gt_verified: false,
      holders: {
        count: 214,
        distribution_percentage: { top_10: '68.2', '11_20': '9.9', '21_40': '8.1', rest: '13.8' },
      },
      mint_authority: 'yes',
      freeze_authority: 'yes',
      is_honeypot: 'unknown',
      developer_holding_percentage: '17.5',
      launchpad_details: { completed: false, graduation_percentage: 61 },
    },
  },
}

function ohlcv(t: SampleToken, points: number) {
  const list: number[][] = []
  let p = t.price / (1 + t.change24 / 100)
  for (let i = points; i > 0; i--) {
    const drift = (t.price - p) / i
    const o = p
    const c = Math.max(p + drift + (Math.sin(i * 1.7) * t.price) / 40, t.price / 50)
    list.push([Math.floor(now / 1000) - i * 3600, o, Math.max(o, c) * 1.01, Math.min(o, c) * 0.99, c, t.liquidity / 10])
    p = c
  }
  list.push([Math.floor(now / 1000), p, t.price, p, t.price, t.liquidity / 10])
  return list.reverse() // CoinGecko returns newest first
}

const snap = bonkSnapshot as unknown as {
  token: unknown
  info: unknown
  pools: unknown
  top_holders: unknown
  trades: unknown
  ohlcv: Record<string, number[][]>
  token_price: { data: { attributes: { token_prices: Record<string, string>; h24_price_change_percentage: Record<string, string> } } }
  simple_price: unknown
}

function snapshotResponse(sub: string): unknown {
  if (sub === '') return snap.token
  if (sub === '/info') return snap.info
  if (sub === '/pools') return snap.pools
  if (sub.startsWith('/top_holders')) return snap.top_holders
  if (sub === '/trades') return snap.trades
  const tf = sub.match(/^\/ohlcv\/(minute|hour|day)$/)
  if (tf) return { data: { attributes: { ohlcv_list: snap.ohlcv[tf[1]] ?? [] } } }
  return undefined
}

export function sampleResponse(pathAndQuery: string): unknown {
  const [path] = pathAndQuery.split('?')
  if (path === '/simple/price') return snap.simple_price
  const priceMatch = path.match(/^\/onchain\/simple\/networks\/solana\/token_price\/(.+)$/)
  if (priceMatch) {
    const mints = priceMatch[1].split(',')
    const token_prices: Record<string, string> = {}
    const h24: Record<string, string> = {}
    const real = snap.token_price.data.attributes
    for (const m of mints) {
      if (m === SAMPLE_MINTS.BONK) {
        token_prices[m] = real.token_prices[m]
        h24[m] = real.h24_price_change_percentage[m]
        continue
      }
      const t = TOKENS[m]
      if (t) {
        token_prices[m] = String(t.price)
        h24[m] = String(t.change24)
      }
    }
    return { data: { attributes: { token_prices, h24_price_change_percentage: h24 } } }
  }
  const m = path.match(/^\/onchain\/networks\/solana\/tokens\/([^/]+)(\/.*)?$/)
  if (!m) return undefined
  const mint = m[1]
  const sub = m[2] ?? ''
  if (mint === SAMPLE_MINTS.BONK) return snapshotResponse(sub)
  const t = TOKENS[mint]
  if (!t) return undefined
  const base = { address: mint, name: t.name, symbol: t.symbol, image_url: null }
  switch (true) {
    case sub === '':
      return {
        data: {
          attributes: {
            ...base,
            decimals: 5,
            price_usd: String(t.price),
            fdv_usd: String(t.fdv),
            total_reserve_in_usd: String(t.liquidity),
            volume_usd: { h24: String(t.liquidity * 0.8) },
          },
        },
      }
    case sub === '/info':
      return { data: { attributes: { ...base, ...t.info } } }
    case sub === '/pools':
      return {
        data: [
          {
            attributes: {
              address: 'SamplePoo1111111111111111111111111111111111',
              name: `${t.symbol} / SOL`,
              pool_created_at: hoursAgo(t.poolAgeHours),
              reserve_in_usd: String(t.liquidity * 0.8),
              base_token_price_usd: String(t.price),
              price_change_percentage: { h1: '0.4', h24: String(t.change24) },
              transactions: {
                h1: { buys: t.tx.h1[0], sells: t.tx.h1[1] },
                h24: { buys: t.tx.h24[0], sells: t.tx.h24[1] },
              },
              volume_usd: { h24: String(t.liquidity * 0.6) },
            },
          },
          {
            attributes: {
              address: 'SamplePoo2222222222222222222222222222222222',
              name: `${t.symbol} / USDC`,
              pool_created_at: hoursAgo(t.poolAgeHours * 0.6),
              reserve_in_usd: String(t.liquidity * 0.2),
              base_token_price_usd: String(t.price),
              price_change_percentage: { h1: '0.2', h24: String(t.change24) },
              transactions: { h1: { buys: 3, sells: 2 }, h24: { buys: 40, sells: 35 } },
              volume_usd: { h24: String(t.liquidity * 0.1) },
            },
          },
        ],
      }
    case sub.startsWith('/top_holders'): {
      const top = Number(
        (t.info.holders as { distribution_percentage: { top_10: string } }).distribution_percentage.top_10,
      )
      const weights = [0.3, 0.18, 0.12, 0.1, 0.08, 0.06, 0.05, 0.04, 0.04, 0.03]
      return {
        data: {
          attributes: {
            holders: weights.map((w, i) => ({
              rank: i + 1,
              address: `SampleHo1der${i}111111111111111111111111111`.slice(0, 44),
              label: i === 0 && t.symbol === 'BONK' ? 'Exchange (sample)' : null,
              percentage: (top * w).toFixed(2),
            })),
          },
        },
      }
    }
    case sub === '/trades':
      return {
        data: Array.from({ length: 12 }, (_, i) => ({
          attributes: {
            kind: (i * 7) % 3 === 0 ? 'sell' : 'buy',
            volume_in_usd: String(Math.round(20 + ((i * 937) % 900))),
            block_timestamp: new Date(now - i * 95_000).toISOString(),
          },
        })),
      }
    case sub.startsWith('/ohlcv/'):
      return { data: { attributes: { ohlcv_list: ohlcv(t, 48) } } }
  }
  return undefined
}
