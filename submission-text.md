# Superteam Earn submission — Pocket Guard

Only the demo video link is blank. Check the form's exact fields on the day; this covers the usual
ones (link, tweet/notes, description).

**Project name:** Pocket Guard

**One-liner:** Scan a Solana token before you buy it — a plain-language safety verdict and naira price from CoinGecko's
on-chain data, with a wallet-signed watchlist and price alerts.

**GitHub repo:** https://github.com/dev-enoch/pocket-guard

**APK:** https://github.com/dev-enoch/pocket-guard/releases/tag/v1.0.1 (pocket-guard-v1.0.1.apk, live data)

**Demo video (≤3 min):** [YouTube/Drive link]

**Description:**

Most Solana tokens people buy from a link or a group chat are traps: the creator keeps mint authority and prints more,
keeps freeze authority and locks your tokens, or the pool has a few thousand dollars of liquidity that disappears an
hour later. Pocket Guard is a native Android app (Expo, started from the official Solana Mobile template) that checks a
token before you buy.

Paste or scan (QR / Solana Pay) a mint and get a verdict — Looks OK, Careful or High risk — with every reason in plain
language:

- honeypot flag, holder concentration (top 10 %), creator's share, launchpad/bonding-curve status and GT Score from
  CoinGecko `/onchain/.../tokens/{address}/info`
- pool age, liquidity and buy vs sell pressure (1h/24h) from `/pools`
- mint & freeze authority read directly from the mint account on Solana (RPC `getAccountInfo`), with CoinGecko as backup
- price in **naira and USD** (CoinGecko `simple/price` with `ngn`), 24H/7D/30D chart from `/ohlcv`, top-10 holders from
  `/top_holders`, latest trades from `/trades`

Wallet: connect with Mobile Wallet Adapter via Seeker Connect (works with the Fake Wallet), then sign a free message to
prove ownership — that signature unlocks a watchlist and local price alerts (expo-notifications, checked in the
foreground and by a background task) stored per wallet.

The CoinGecko key never ships: the app talks to a small Cloudflare Worker (https://pocket-guard-proxy.arhyelphilip024.workers.dev, /health keyConfigured: true) that holds the key as a secret, allows only
the 8 endpoints the app uses, validates addresses, and caches at the edge. "Data by CoinGecko API" is shown on every
data screen.

Built for Nigerian and other emerging-market Solana users who meet new tokens on Telegram and X and want a fast
"should I touch this?" answer in their own currency.

**Tech:** Expo 58 / React Native 0.88, @solana/kit, @solana-mobile/seeker-connect-react-native, TanStack Query,
expo-camera, expo-notifications, expo-background-task, react-native-svg; Cloudflare Worker proxy.

**Short tweet (optional):**
Built Pocket Guard for the @CoinGecko × @solanamobile Seeker bounty: scan any Solana token before you buy — mint/freeze
authority, liquidity, pool age, holders and sell pressure in plain language, priced in naira. Wallet-signed watchlist +
alerts. https://github.com/dev-enoch/pocket-guard [video link]
