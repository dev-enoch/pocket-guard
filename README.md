# Pocket Guard

**Scan a Solana token before you buy it.** Paste or scan a token mint and Pocket Guard gives a plain-language
verdict - _Looks OK_, _Careful_ or _High risk_ - with the reasons behind it: can more be printed, can your tokens be
frozen, how deep the liquidity is, how new the pool is, who holds the supply, and whether sellers are dumping. Price is
shown in **naira and dollars**. Connect your Seeker wallet, sign once to prove it's yours, and keep a private watchlist
with local price alerts.

Built for the Superteam Earn bounty _Long Tail: Seeker Mobile Apps with CoinGecko Data_. Native Android (Expo /
React Native), started from the official Solana Mobile template (`npx solana-mobile@latest create`, template
`expo-kit-minimal`).

**APK:** [pocket-guard-v1.0.1.apk](https://github.com/dev-enoch/pocket-guard/releases/tag/v1.0.1) (live CoinGecko data via
the proxy below) · **Demo video:** _link goes here_

**Live proxy:** https://pocket-guard-proxy.arhyelphilip024.workers.dev (`/health` returns `keyConfigured: true`). The
release APK is built with `EXPO_PUBLIC_PROXY_URL` set to this proxy, so it shows live data, no sample-data banner.
The CoinGecko key lives only as a Cloudflare secret in the proxy; it is not in the app, APK or repo.

## Judge quick test (2 minutes)

1. Install the APK: [pocket-guard-v1.0.1.apk](https://github.com/dev-enoch/pocket-guard/releases/tag/v1.0.1)
   (arm64, Android 7+). Open it. There is no SAMPLE DATA banner, prices are live.
2. Tap **BONK** on the home screen, or paste any Solana token mint. You get a verdict (Looks OK / Careful / High
   risk), the reasons behind it, and the price in USD and naira, all from CoinGecko. Try a fresh pump.fun mint too
   and watch the verdict change. Check the proxy yourself:
   `curl https://pocket-guard-proxy.arhyelphilip024.workers.dev/health`
3. Tap **Connect with Seeker**, approve in your MWA wallet (Fake Wallet works, see below), then **Sign to unlock
   watchlist** and approve the free message signature. Add the token to your watchlist and set a price alert.

That is the whole product: CoinGecko data in, plain-language verdict out, wallet-signed watchlist on top.

## Screenshots

Screenshots to be added from a real device before submission (home, verdict, reasons, watchlist).

| Home         | Verdict      | Reasons      | Watchlist    |
| ------------ | ------------ | ------------ | ------------ |
| _screenshot_ | _screenshot_ | _screenshot_ | _screenshot_ |

<!-- Add 2-4 screenshots/GIFs to docs/ and link them here before submitting. -->

## How CoinGecko API is used

CoinGecko data is the core of every screen. All calls go through the Pocket Guard proxy (below), which holds the key.

| Feature                                                                                                                                           | CoinGecko endpoint                                                        |
| ------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Price (USD), FDV, liquidity, 24h volume                                                                                                           | `GET /onchain/networks/solana/tokens/{address}`                           |
| Safety signals: honeypot flag, mint/freeze authority, holder distribution (top 10 %), creator holding, launchpad / bonding-curve status, GT Score | `GET /onchain/networks/solana/tokens/{address}/info`                      |
| Pool age, per-pool liquidity, buys vs sells (1h, 24h)                                                                                             | `GET /onchain/networks/solana/tokens/{address}/pools`                     |
| Top 10 holders list                                                                                                                               | `GET /onchain/networks/solana/tokens/{address}/top_holders?holders=10`    |
| Latest trades                                                                                                                                     | `GET /onchain/networks/solana/tokens/{address}/trades`                    |
| Price chart (24H / 7D / 30D)                                                                                                                      | `GET /onchain/networks/solana/tokens/{address}/ohlcv/{minute\|hour\|day}` |
| Watchlist & alert prices (batch)                                                                                                                  | `GET /onchain/simple/networks/solana/token_price/{addresses}`             |
| Naira rate (USDC → NGN) and SOL price                                                                                                             | `GET /simple/price?ids=usd-coin,solana&vs_currencies=usd,ngn`             |

Every screen that shows this data carries the **“Data by CoinGecko API”** attribution, linked to coingecko.com/en/api.

The verdict (`lib/risk.ts`) turns these fields into points: honeypot +50, mint authority +25, freeze authority +25,
liquidity < $10K +25 (< $100K +12), first pool < 24h +20 (< 7d +10), top-10 holders > 50% +20 (> 30% +10), creator

> 10% +10, sell-dominated trading +10, still on bonding curve +10, GT Score < 30 +10. 0-19 _Looks OK_, 20-49 _Careful_,
> 50+ _High risk_; any single red flag is at least _Careful_; fewer than three checks with data → _Not enough data_.

## How Solana Mobile is used

- **Mobile Wallet Adapter via Seeker Connect** (`@solana-mobile/seeker-connect-react-native`): the home screen's
  _Connect with Seeker_ button authorizes the wallet (devnet). Works with any MWA wallet, including the Fake Wallet.
- **Sign to prove ownership**: before the watchlist and alerts unlock, the app asks the wallet to sign a short
  message (wallet address + random nonce + time) with `signMessages`. No transaction, no SOL. The signature is stored
  per wallet; the app also tries to verify it on-device with `@solana/kit` (`verifySignature`), and shows _VERIFIED_
  when the runtime supports Ed25519.
- **Watchlist & alerts are tied to the wallet**: storage is keyed by the connected address, so another wallet on the
  same phone sees its own list.
- **Solana RPC**: mint and freeze authority are read directly from the token's mint account on mainnet
  (`getAccountInfo`, `jsonParsed`) - the authoritative source - with CoinGecko's token info as fallback.

### Testing with the Fake Wallet

1. Install the Fake Wallet APK: `gh release download v2.1.1 -R solana-mobile/mobile-wallet-adapter -p fakewallet-v1-debug.apk` then `adb install fakewallet-v1-debug.apk`.
2. Install the Pocket Guard APK and open it.
3. Tap **Connect with Seeker** → approve in Fake Wallet.
4. Tap **Sign to unlock watchlist** → approve the sign request. The badge turns **SIGNED ✓**.
5. Check a token (e.g. tap _BONK_), tap **Watch**, set a price alert.

## Setup

Requirements: Node 20+, JDK 17, Android SDK (API 36), an Android device/emulator with an MWA wallet.

```bash
npm install
cp .env.example .env        # set EXPO_PUBLIC_PROXY_URL to your deployed proxy
npm run android             # dev build on a connected device/emulator
```

Without `EXPO_PUBLIC_PROXY_URL` the app runs in **sample-data mode**: every screen shows a _SAMPLE DATA_ banner and
uses built-in example tokens, so the UI can be reviewed without a key. Never put the CoinGecko key in `.env` -
`EXPO_PUBLIC_*` values are compiled into the APK.

```bash
npm test             # unit tests (risk engine, parsing, sample-mode report, alerts)
npx tsc --noEmit     # type check
npx expo lint        # lint
cd proxy && npm test # proxy tests
```

## The CoinGecko proxy (Cloudflare Worker)

`proxy/` is a ~200-line Cloudflare Worker. It:

- reads the key from the `COINGECKO_API_KEY` **secret** (never in code, `wrangler.toml`, the app or the repo);
- only forwards an **allowlist** of the 8 endpoints above (Solana only, address-validated, allowed query params only)
  - anything else gets 403, non-GET gets 405;
- caches responses at the edge (30 s for prices/trades, 60 s pools/charts, 5 min token info/holders);
- returns 503 with a clear message if the key is missing; `GET /health` reports `{ ok, keyConfigured }`.

Deploy:

```bash
cd proxy
npm install
npx wrangler login                          # your Cloudflare account
npx wrangler secret put COINGECKO_API_KEY   # paste the key when prompted
npx wrangler deploy                         # prints https://pocket-guard-proxy.<subdomain>.workers.dev
curl https://pocket-guard-proxy.<subdomain>.workers.dev/health
```

Local: `cp .dev.vars.example .dev.vars`, put the key in `.dev.vars` (git-ignored), `npx wrangler dev`.

`scripts/check-no-secrets.sh` fails if anything that looks like a CoinGecko key, or a `.env` / `.dev.vars` file, is
tracked. Run it before every commit.

## Build the APK locally

No EAS cloud is needed. Create a keystore **outside** the repo once:

```bash
mkdir -p ~/pocket-guard-secrets
keytool -genkeypair -v -storetype JKS -keystore ~/pocket-guard-secrets/pocket-guard-release.jks \
  -alias pocketguard -keyalg RSA -keysize 2048 -validity 10000
```

Then:

```bash
export POCKETGUARD_KEYSTORE=~/pocket-guard-secrets/pocket-guard-release.jks
export POCKETGUARD_KEY_ALIAS=pocketguard
export POCKETGUARD_STORE_PASSWORD='...'  POCKETGUARD_KEY_PASSWORD='...'
./scripts/build-apk.sh
# → android/app/build/outputs/apk/release/app-release.apk
```

`build-apk.sh` runs the secret check, `expo prebuild`, wires release signing to those environment variables
(`scripts/apply-release-signing.js`, nothing written to disk) and runs `./gradlew assembleRelease`.

## Project map

```
app/                 screens (expo-router): index, scan, token/[mint], alerts, about
components/          wallet card, guard (watchlist/alerts) provider, chart, UI kit, Seeker wallet provider (template)
lib/                 coingecko client, risk engine, Solana RPC, token report, watchlist/alerts, sample data
proxy/               Cloudflare Worker that holds the CoinGecko key
scripts/             check-no-secrets, build-apk, apply-release-signing
```

## Disclaimer

Pocket Guard flags risks; it cannot prove a token is safe. Not financial advice.

Data by [CoinGecko API](https://www.coingecko.com/en/api). Licensed under Apache-2.0.
