/** Prices of memecoins span 1e-10 to 1e5, so pick precision from magnitude. */
export function formatPrice(value: number | null | undefined, currency: 'USD' | 'NGN'): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—'
  const symbol = currency === 'USD' ? '$' : '₦'
  const abs = Math.abs(value)
  if (abs === 0) return `${symbol}0`
  if (abs >= 1000) return `${symbol}${Math.round(value).toLocaleString('en-US')}`
  if (abs >= 1) return `${symbol}${value.toFixed(2)}`
  if (abs >= 0.01) return `${symbol}${value.toFixed(4)}`
  // Tiny prices: show significant digits, e.g. $0.00001234
  const digits = Math.min(12, Math.max(4, 3 - Math.floor(Math.log10(abs))))
  return `${symbol}${value.toFixed(digits).replace(/0+$/, '')}`
}

/** $1.2K, $3.4M, ₦5.6B */
export function formatCompact(value: number | null | undefined, currency: 'USD' | 'NGN'): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—'
  const symbol = currency === 'USD' ? '$' : '₦'
  const abs = Math.abs(value)
  const units: [number, string][] = [
    [1e12, 'T'],
    [1e9, 'B'],
    [1e6, 'M'],
    [1e3, 'K'],
  ]
  for (const [size, suffix] of units) {
    if (abs >= size) return `${symbol}${(value / size).toFixed(abs / size >= 100 ? 0 : 1)}${suffix}`
  }
  return `${symbol}${value.toFixed(0)}`
}

export function formatPercent(value: number | null | undefined, signed = false): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—'
  const sign = signed && value > 0 ? '+' : ''
  return `${sign}${value.toFixed(Math.abs(value) >= 10 ? 0 : 1)}%`
}

export function formatAge(hours: number | null | undefined): string {
  if (hours === null || hours === undefined || !Number.isFinite(hours)) return 'unknown age'
  if (hours < 1) return `${Math.max(1, Math.round(hours * 60))} minutes`
  if (hours < 48) return `${Math.round(hours)} hours`
  const days = hours / 24
  if (days < 60) return `${Math.round(days)} days`
  const months = days / 30.4
  if (months < 24) return `${Math.round(months)} months`
  return `${(days / 365).toFixed(1)} years`
}

export function toNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null
  const n = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(n) ? n : null
}
