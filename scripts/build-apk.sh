#!/usr/bin/env bash
# Build a signed release APK locally (no EAS cloud, no accounts).
#
# Needs: JDK 17, Android SDK (ANDROID_HOME), Node 20+, and a keystore OUTSIDE the repo.
#   keytool -genkeypair -v -storetype JKS -keystore ~/pocket-guard-secrets/pocket-guard-release.jks \
#     -alias pocketguard -keyalg RSA -keysize 2048 -validity 10000
#
# Usage:
#   export POCKETGUARD_KEYSTORE=~/pocket-guard-secrets/pocket-guard-release.jks
#   export POCKETGUARD_KEY_ALIAS=pocketguard
#   export POCKETGUARD_STORE_PASSWORD=...   # never commit these
#   export POCKETGUARD_KEY_PASSWORD=...
#   ./scripts/build-apk.sh
set -euo pipefail
cd "$(dirname "$0")/.."

: "${POCKETGUARD_KEYSTORE:?set POCKETGUARD_KEYSTORE}"
: "${POCKETGUARD_KEY_ALIAS:?set POCKETGUARD_KEY_ALIAS}"
: "${POCKETGUARD_STORE_PASSWORD:?set POCKETGUARD_STORE_PASSWORD}"
: "${POCKETGUARD_KEY_PASSWORD:?set POCKETGUARD_KEY_PASSWORD}"

if [ -f .env ]; then
  grep -q '^EXPO_PUBLIC_PROXY_URL=https://' .env || echo "warning: EXPO_PUBLIC_PROXY_URL not set in .env — the APK will run in SAMPLE DATA mode"
else
  echo "warning: no .env — the APK will run in SAMPLE DATA mode"
fi

./scripts/check-no-secrets.sh
npx expo prebuild -p android --clean --no-install

# Inject release signing into the generated (git-ignored) android/ project.
node scripts/apply-release-signing.js

# v1.0.0 crashed instantly on a Galaxy S23 (no splash). R8 minify/shrink is a
# prime suspect for stripping native-module/reflection classes, so release
# builds ship unminified until on-device verified.
sed -i 's/android.enableMinifyInReleaseBuilds=true/android.enableMinifyInReleaseBuilds=false/' android/gradle.properties
sed -i 's/android.enableShrinkResourcesInReleaseBuilds=true/android.enableShrinkResourcesInReleaseBuilds=false/' android/gradle.properties
grep -E 'enableMinify|enableShrink' android/gradle.properties || true

cd android
./gradlew assembleRelease --no-daemon
cd ..
APK=android/app/build/outputs/apk/release/app-release.apk
ls -lh "$APK"
echo "Built $APK"
