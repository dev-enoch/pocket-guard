# Pocket Guard — demo video script (target 2:30, hard limit 3:00)

Record the phone screen (Android: Quick Settings → Screen record, with mic). Use the **release APK built with the
live proxy URL** (not sample mode — make sure no yellow "SAMPLE DATA" banner shows). Install the Fake Wallet first.
Speak slowly; the numbers on screen will be live, so read what you see.

---

**0:00–0:15 — The problem (home screen)**

> "On Solana, a new token launches every few seconds and most of them are traps — the creator can print more, freeze
> your tokens, or pull the liquidity. Pocket Guard checks a token before you buy it, using CoinGecko's on-chain data,
> and shows the price in naira."

**0:15–0:45 — Wallet connect + sign (the required wallet flow)**

1. Tap **Connect with Seeker** → Fake Wallet opens → **Authorize**.

> "It connects with Mobile Wallet Adapter through Seeker Connect."

2. Tap **Sign to unlock watchlist** → Fake Wallet shows the message → **Sign**.

> "To unlock my watchlist I sign a free message that proves I own this wallet — no transaction, no SOL."

3. Point at the badge: **SIGNED ✓**.

**0:45–1:30 — Check a safe-looking token**

1. Tap **BONK** under "Try".

> "Here's BONK. The verdict is at the top." Read the stamp (e.g. _LOOKS OK_) and the risk score.

2. Point at the big **₦ price** and the $ price below it, then the dollar-to-naira rate.

> "Price in naira first, from CoinGecko's naira rate."

3. Switch the chart **24H → 7D → 30D**.
4. Scroll to **Why this verdict**: read two reasons aloud (mint authority revoked, liquidity).

> "Every check is in plain language. Mint and freeze authority come straight from the Solana mint account."

5. Tap **Watch**. Type a price a little above the current one → **Alert above**.

**1:30–2:10 — Check a risky token**

1. Back. Paste the mint of a token launched today (copy one from GeckoTerminal's _New pools → Solana_ just before
   recording) → **Check token**. (Or tap **Scan QR** and scan a QR of the mint to show the camera scan.)

> "Now a token that launched a few hours ago." Read the red reasons: pool age, liquidity, top-10 holders,
> freeze authority, sells vs buys.

2. Scroll **Top 10 holders** and **Latest trades**.

> "Top holders and live trades from CoinGecko's on-chain API."

**2:10–2:30 — Watchlist, alerts, attribution, key safety**

1. Back to home: the watchlist now shows BONK with its stamp. Tap **Alerts ›**.

> "Alerts are checked every minute while the app is open and in the background, with a phone notification."

2. Point at **"Data by CoinGecko API"** at the bottom.

> "All CoinGecko data goes through my own Cloudflare proxy, so the API key is never in the app or the repo.
> Pocket Guard — scan before you buy."

---

Checklist before recording: proxy https://pocket-guard-proxy.arhyelphilip024.workers.dev/health shows `keyConfigured: true` (verified 14 Dec 2026, live SOL/NGN data returning); airplane mode off; notifications allowed;
Fake Wallet installed; screen recorder includes audio; total under 3:00.
