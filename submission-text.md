# Superteam Earn submission - Pocket Guard

Fill the blank fields (demo video, X handle) before submitting. Everything else is copy-paste ready.

**Project name:** Pocket Guard

**One-liner:** Scan a Solana token before you buy it. Pocket Guard gives a plain-language safety verdict and a naira
price from CoinGecko on-chain data, with a wallet-signed watchlist and price alerts.

**GitHub repo:** https://github.com/dev-enoch/pocket-guard

**APK (installable, live data):** https://github.com/dev-enoch/pocket-guard/releases/tag/v1.0.1
(pocket-guard-v1.0.1.apk, arm64, Android 7+)

**Demo video (max 3 min):** [PASTE YOUTUBE/DRIVE LINK HERE]

**Team / X handle:** [PASTE YOUR X HANDLE HERE, e.g. @yourhandle]

**Screenshots:** [Attach 2-4 phone screenshots: home, verdict, reasons, watchlist]

## Role of CoinGecko API

CoinGecko is the data engine of the whole app. Every verdict, price, chart and alert comes from CoinGecko on-chain
endpoints, called through a small Cloudflare Worker proxy so the API key never ships in the app:

- Token price, FDV, liquidity, 24h volume: `GET /onchain/networks/solana/tokens/{address}`
- Safety signals (honeypot flag, mint/freeze authority, holder distribution, creator holding, launchpad and
  bonding-curve status, GT Score): `GET /onchain/networks/solana/tokens/{address}/info`
- Pool age, per-pool liquidity, buys vs sells (1h and 24h): `GET /onchain/networks/solana/tokens/{address}/pools`
- Top 10 holders: `GET /onchain/networks/solana/tokens/{address}/top_holders`
- Latest trades: `GET /onchain/networks/solana/tokens/{address}/trades`
- Price chart 24H/7D/30D: `GET /onchain/networks/solana/tokens/{address}/ohlcv/...`
- Watchlist and alert prices (batch): `GET /onchain/simple/networks/solana/token_price/{addresses}`
- Naira rate and SOL price: `GET /simple/price?ids=usd-coin,solana&vs_currencies=usd,ngn`

Proxy: https://pocket-guard-proxy.arhyelphilip024.workers.dev - check `/health` returns `keyConfigured: true`.
The proxy holds the key as a Cloudflare secret, allows only the 8 endpoints above, validates token addresses, and
caches at the edge. "Data by CoinGecko API" attribution is shown on every data screen and in the README.

## How the project uses Solana

- Built from the official Solana Mobile template (`npx solana-mobile@latest create`, template `expo-kit-minimal`),
  native Android with Expo 58 / React Native 0.88.
- Wallet connect through Mobile Wallet Adapter via Seeker Connect
  (`@solana-mobile/seeker-connect-react-native`), devnet, works with Seeker and any MWA wallet including Fake Wallet.
- Sign-to-prove-ownership: the wallet signs a short message (address + nonce + time) with `signMessages`. No
  transaction, no SOL spent. That signature unlocks a watchlist and local price alerts stored per wallet address.
- Mint and freeze authority are read directly from the token mint account on Solana mainnet via RPC
  (`getAccountInfo`, jsonParsed), with CoinGecko token info as fallback.
- QR scanning supports Solana Pay style mint links, so a token shared in a group chat can be checked in seconds.

## Description, mapped to the judging criteria

**Usefulness.** Most Solana tokens people buy from a link or a group chat are traps: the creator keeps mint authority
and prints more, keeps freeze authority and locks your tokens, or the pool has a few thousand dollars of liquidity
that disappears an hour later. Pocket Guard answers "should I touch this?" before money moves, in plain language and
in naira, for Nigerian and other emerging-market Solana users who meet new tokens on Telegram and X. Paste or scan a
mint, get Looks OK, Careful or High risk, with every reason spelled out: honeypot flag, holder concentration (top 10
percent), creator share, launchpad and bonding-curve status, GT Score, pool age, liquidity, buy vs sell pressure,
mint and freeze authority, plus USD and NGN price, chart, top holders and latest trades.

**CoinGecko data at work.** Eight CoinGecko endpoints drive every screen (listed above). The verdict engine
(`lib/risk.ts`) scores real CoinGecko fields: honeypot, mint/freeze authority, thin liquidity, young pool, holder
concentration, creator holding, sell-dominated trading, bonding curve, low GT Score. Verified against real tokens
during development, including BONK (established, deep liquidity) and a fresh pump.fun token (young pool, bonding
curve), and the response shapes were corrected against live API answers. Prices convert to naira using CoinGecko
`simple/price` with `ngn`, so a Maiduguri user sees what a token costs in the currency they actually spend.

**Execution.** A judge can verify everything from the README in minutes: install the release APK (live data, no
sample banner), tap BONK for a live verdict, paste any mint, connect a wallet and sign. The README has a Judge
quick test section at the top, full setup instructions, `.env.example` with no real keys, and proxy deploy steps.
Tests: 30/30 app unit tests and 7/7 proxy tests pass, TypeScript and lint clean, secret scan clean (the CoinGecko
key is not in the repo, APK or app; it lives only as a Cloudflare secret). Without a proxy URL the app still runs
in clearly labelled sample-data mode, so the UI can be reviewed with no key at all.

**Solana integration.** Official Solana Mobile template, Seeker Connect wallet flow with message signing, per-wallet
watchlist and alerts, mainnet RPC authority checks, Solana Pay QR scanning. Details in the section above.

**Design and demo.** One job per screen: scan, verdict, reasons, watchlist. Big verdict first, reasons in plain
language under it, naira price next to USD, dark high-contrast UI readable outdoors. Demo video (max 3 min) shows
the full flow: open app, check BONK live, check a risky fresh token, connect wallet, sign, add to watchlist, set
an alert.

**Tech:** Expo 58 / React Native 0.88, @solana/kit, @solana-mobile/seeker-connect-react-native, TanStack Query,
expo-camera, expo-notifications, expo-background-task, react-native-svg, Cloudflare Worker proxy.

## Short tweet (optional)

Built Pocket Guard for the @CoinGecko x @solanamobile Seeker bounty: scan any Solana token before you buy. Mint and
freeze authority, liquidity, pool age, holders and sell pressure in plain language, priced in naira. Wallet-signed
watchlist and alerts. https://github.com/dev-enoch/pocket-guard [video link]
