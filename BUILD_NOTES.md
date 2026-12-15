# Pocket Guard - build notes

Started 12 Dec 2026 13:30 WAT for the Superteam Earn bounty *Long Tail: Seeker Mobile Apps with CoinGecko Data*.
Submission deadline: **15 Dec 23:59 UTC = Wed 16 Dec 00:59 WAT.**

## Choices made

- Template: `npx solana-mobile@latest create pocket-guard --template expo-kit-minimal --pm npm --skip-install --skip-git`
  (official Solana Mobile CLI; Expo 58 / RN 0.88 / @solana/kit / Seeker Connect). Template demo screens removed with
  the template's own `reset-project` script (commit `0bcd259`), so the scaffold history is visible.
- Wallet: Seeker Connect (MWA under the hood) on **devnet** - connect + `signMessages` only, no transactions.
- Token data: CoinGecko on-chain endpoints for Solana **mainnet** tokens; mint/freeze authority from mainnet RPC.
- Proxy: **Cloudflare Worker** (`proxy/`), key in the `COINGECKO_API_KEY` secret, 8-route allowlist, edge cache.
- No proxy URL → sample-data mode with a visible "SAMPLE DATA" banner (two fake tokens: a blue-chip and a fresh pump).
- Design: "printed safety slip" - paper `#F4F1EA`, ink `#1B1B18`, three verdict inks, rotated stamp, dashed slip.
- Risk engine: points per check (see README / `lib/risk.ts`), bands 0-19 / 20-49 / 50+.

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
- On-device Ed25519 verification (`verifySignature`) - Hermes may lack it; the app then shows "SIGNED ✓" without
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
- Fresh tokens can have `total_reserve_in_usd: null`, `gt_score: null`, `holders.count: null` - already handled.
Sample mode now serves a real BONK snapshot (`lib/fixtures/bonk-2026-12-12.json`, trimmed); the "risky pump" sample stays illustrative.
Real BONK verdict: SAFE, score 10 (top-10 holders 40.4% → caution). Proxy allowlist accepts all 10 app paths.

## APK status (12 Dec 2026, 17:48 WAT): BUILT
- `gradlew assembleRelease` succeeded on Muse's VM (run 16 after warming the dependency cache).
- Copy: `~/workspace/pocket-guard-dist/pocket-guard-v1.0.0-sample-mode.apk` (≈95 MB, arm64-v8a + x86_64).
  Package `com.devenoch.pocketguard`, version 1.0.0 (code 1), signed with APK Signature Scheme v2 using the local
  release keystore in `~/workspace/pocket-guard-secrets/` (outside the repo). `apksigner verify` passes.
- Checked the Hermes bundle inside the APK: no `pro-api.coingecko.com`, no `x-cg-pro-api-key`, no `CG-…` key pattern.
  It contains the "Data by CoinGecko" attribution.
- **This build has no `EXPO_PUBLIC_PROXY_URL`, so it runs in labelled SAMPLE mode.** After the proxy is deployed,
  put the worker URL in `.env` and rebuild: `source ~/workspace/pocket-guard-secrets/signing.env && ./scripts/build-apk.sh`.
  The Gradle cache is warm now, so a rebuild here takes minutes, not an hour.
- VM quirks (build tooling only, kept in `~/workspace/tools`, not in the repo): the sandbox egress drops TLS without
  ALPN and truncates long downloads, so Java talks to a local forwarder (`tls-forwarder.py 8898`) that fetches each
  file with curl (resumable) and hands Gradle the complete body. `source ~/workspace/tools/android-env.sh` sets it up.

## APK status (14 Dec 2026, ~21:21 WAT): LIVE-DATA BUILD BUILT
- Proxy live: https://pocket-guard-proxy.arhyelphilip024.workers.dev/health → {"ok":true,"keyConfigured":true};
  /api/v3/simple/price returns real SOL USD/NGN data. Key pasted by Enoch into Cloudflare as a secret.
- Release APK rebuilt with EXPO_PUBLIC_PROXY_URL set to the live proxy (sample mode off):
  `~/workspace/pocket-guard-dist/pocket-guard-v1.0.0.apk`, 53 MB, arm64-v8a only (Seeker/phones),
  package com.devenoch.pocketguard, version 1.0.0 (code 1), same release keystore, apksigner verify passes.
  SHA-256: 78efc019ab6b007196b8dd6bf1e92cb976504bb9147f8ca8216c0e35d6f388db
- Bundle checks: proxy URL present; no pro-api.coingecko.com, no x-cg-pro-api-key, no CG-… key pattern,
  no SAMPLE DATA banner string; "Data by CoinGecko" attribution present. check-no-secrets clean.
- Tests: tsc clean, lint clean, 30 app tests pass, 7 proxy tests pass.
- Remaining: GitHub push + Release v1.0.0 upload of the APK, wallet test on device, demo video, Superteam submission.

## APK v1.0.1 (15 Dec 2026): crash-on-launch fix build
- v1.0.0 closed instantly on Enoch's Galaxy S23 (no splash). No device log available,
  so root cause is not proven; fixed every native/entry suspect at once:
  removed expo-dev-client from release (plugin + dependency), added missing
  babel.config.js (babel-preset-expo), disabled R8 minify/shrink in release
  (scripts/build-apk.sh), guarded quick-crypto install, notification/background-task
  top-level registration, and SeekerConnect restore; added root error boundary.
- `pocket-guard-v1.0.1.apk`: 67 MB, arm64-v8a, version 1.0.1 (code 2), same keystore,
  apksigner verify passes. SHA-256 d3993d40f8125a2bbe8bde6edb8eb7390eccee5f4412aebc07bffeb3251416a4
- Bundle scan: proxy URL present, no pro-api.coingecko.com, no x-cg-pro-api-key,
  no SAMPLE DATA, attribution present, no DevLauncher classes, SeekerConnect present.
- Tests: tsc clean, lint clean, 30/30 app tests.
- Still needs on-device confirmation that it opens (S23) before submission.
