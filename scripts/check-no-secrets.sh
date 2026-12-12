#!/usr/bin/env bash
# Fails if anything that looks like a CoinGecko key or a filled-in secret is tracked or staged.
# Run before every commit:  ./scripts/check-no-secrets.sh
set -euo pipefail
cd "$(dirname "$0")/.."

fail=0
files=$(git ls-files --cached --others --exclude-standard | grep -v '^node_modules/' || true)

# CoinGecko keys start with CG- followed by ~20+ chars.
if echo "$files" | xargs -r grep -nE 'CG-[A-Za-z0-9]{16,}' 2>/dev/null; then
  echo "!! Possible CoinGecko API key found above"; fail=1
fi
# Any env-style assignment of the key that is not the placeholder.
if echo "$files" | xargs -r grep -nE 'COINGECKO_API_KEY\s*=\s*[^[:space:]]+' 2>/dev/null \
  | grep -vE 'your-coingecko-api-key-here|COINGECKO_API_KEY\s*=\s*$|process\.env|env\.COINGECKO|secret put'; then
  echo "!! COINGECKO_API_KEY assigned a real-looking value above"; fail=1
fi
# Real env files must never be tracked.
if echo "$files" | grep -nE '(^|/)\.env$|(^|/)\.dev\.vars$|\.env\.local$'; then
  echo "!! A real env file is tracked"; fail=1
fi

if [ "$fail" -eq 0 ]; then echo "check-no-secrets: clean"; fi
exit "$fail"
