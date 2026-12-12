# Pocket Guard — build notes

Started 12 Dec 2026 13:30 WAT for the Superteam Earn bounty *Long Tail: Seeker Mobile Apps with CoinGecko Data*.
Submission deadline: **15 Dec 23:59 UTC = Wed 16 Dec 00:59 WAT.**

## Choices made

- Template: `npx solana-mobile@latest create pocket-guard --template expo-kit-minimal --pm npm --skip-install --skip-git`
  (official Solana Mobile CLI; Expo 58 / RN 0.88 / @solana/kit / Seeker Connect). Template demo screens removed with
  the template's own `reset-project` script (commit `0bcd259`), so the scaffold history is visible.
- Wallet: Seeker Connect (MWA under the hood) on **devnet** — connect + `signMessages` only, no transactions.
- Token data: CoinGecko on-chain endpoints for Solana **mainnet** tokens; mint/freeze authority from mainnet RPC.
- Proxy: **Cloudflare Worker** (`proxy/`), key in the `COINGECKO_API_KEY` secret, 8-route allowlist, edge cache.
- No proxy URL → sample-data mode with a visible "SAMPLE DATA" banner (two fake tokens: a blue-chip and a fresh pump).
- Design: "printed safety slip" — paper `#F4F1EA`, ink `#1B1B18`, three verdict inks, rotated stamp, dashed slip.
- Risk engine: points per check (see README / `lib/risk.ts`), bands 0–19 / 20–49 / 50+.

## Verified here

- `npx tsc --noEmit` clean; `npx expo lint` clean; `prettier` applied.
- `npm test`: 27 tests pass (risk engine, mint parsing incl. Solana Pay URIs, formatting, sample-mode report building,
  mint-account parsing, signature extraction, alert triggering, template provider test).
- `cd proxy && npm test`: 7 tests pass (allowlist, query filtering, key never leaked in responses, 503 without key,
  405 for non-GET).
- `scripts/check-no-secrets.sh` run before every commit: clean.
- `expo prebuild -p android` succeeds.

## NOT verified here (no device/emulator, no key)

- Wallet connect/sign with Fake Wallet on a real device or emulator.
- Live CoinGecko responses through the deployed proxy (endpoint paths and fields were checked against the CoinGecko
  docs on 12 Dec; `top_holders` and holder distribution are marked beta by CoinGecko).
- On-device Ed25519 verification (`verifySignature`) — Hermes may lack it; the app then shows "SIGNED ✓" without
  "VERIFIED" and still unlocks.
- QR scanning, notifications and the background task on a device.

## Build environment on Muse's VM (for reference)

- JDK 17 + Android SDK (platform 36, build-tools 36.0.0) under `~/workspace/tools/`; `source ~/workspace/tools/android-env.sh`.
- Network quirk: Java must run with `JAVA_TOOL_OPTIONS=-Djava.net.preferIPv4Stack=true` and go through a local no-auth
  forwarder (`python3 ~/workspace/tools/local-proxy.py 8899`); the egress CA was imported into the JDK truststore.
  The Gradle wrapper zip was downloaded with curl and `distributionUrl` pointed at it (android/ is generated, git-ignored).
- Release keystore + passwords: `~/workspace/pocket-guard-secrets/` (outside the repo, chmod 600). Never commit.

## APK

See the "APK status" section at the bottom (updated after the Gradle run).

## Real CoinGecko API check (12 Dec 2026, ~15:30 WAT)
Called the real Analyst API through Muse's stored connection (key never written to disk or repo) for BONK
`DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263` and a fresh pump.fun token. Every endpoint the app uses returned 200:
token, info, pools, top_holders?holders=10, trades, ohlcv minute/hour/day, onchain simple token_price, simple/price (usd,ngn).
Field names matched `lib/coingecko.ts`. Fixed from the real responses:
- `is_honeypot` (and mint/freeze authority) come back as strings `"yes" | "no" | "unknown"`, not booleans.
- `top_holders` returns `{"data": []}` when CoinGecko has no holder data (fresh pump.fun tokens); this used to crash the report.
- `launchpad_details` also appears on the token endpoint; used as a fallback for the bonding-curve check.
- Fresh tokens can have `total_reserve_in_usd: null`, `gt_score: null`, `holders.count: null` — already handled.
Sample mode now serves a real BONK snapshot (`lib/fixtures/bonk-2026-12-12.json`, trimmed); the "risky pump" sample stays illustrative.
Real BONK verdict: SAFE, score 10 (top-10 holders 40.4% → caution). Proxy allowlist accepts all 10 app paths.
