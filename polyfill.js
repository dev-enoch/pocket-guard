// Native crypto polyfill must never take the app down at launch: if the
// Nitro/quick-crypto bindings fail to load on a device, open the UI anyway
// (wallet signing may be unavailable, token checks still work).
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { install } = require('react-native-quick-crypto')
  install()
} catch {
  // Fall through with Hermes defaults.
}
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('react-native-get-random-values')
} catch {
  // Best effort only.
}
