// Runtime configuration. EXPO_PUBLIC_* values are inlined into the bundle at build time,
// so ONLY public values may go here. The CoinGecko key never does — it lives in the proxy.

const proxy = (process.env.EXPO_PUBLIC_PROXY_URL ?? '').trim().replace(/\/$/, '')

export const Config = {
  /** Base URL of the Pocket Guard proxy (Cloudflare Worker). Empty = sample-data mode. */
  proxyUrl: proxy,
  /** Mainnet RPC for reading token mint accounts (public data, read-only). */
  mainnetRpc: (process.env.EXPO_PUBLIC_SOLANA_MAINNET_RPC ?? 'https://api.mainnet-beta.solana.com').trim(),
  /** True when no proxy is configured: the app shows clearly labelled sample data. */
  sampleMode: !proxy || process.env.EXPO_PUBLIC_SAMPLE_MODE === '1',
}

export const ATTRIBUTION = {
  text: 'Data by CoinGecko API',
  url: 'https://www.coingecko.com/en/api',
}
