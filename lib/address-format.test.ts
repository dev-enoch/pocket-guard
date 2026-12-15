import { describe, expect, it } from 'vitest'
import { extractMint, shortAddress } from './address'
import { formatAge, formatCompact, formatPrice } from './format'

const BONK = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263'
const USDC = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'
const RECIPIENT = '9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM'

describe('extractMint', () => {
  it('accepts a bare address', () => expect(extractMint(`  ${BONK} `)).toBe(BONK))
  it('prefers spl-token in a Solana Pay URI', () =>
    expect(extractMint(`solana:${RECIPIENT}?amount=1&spl-token=${USDC}&label=Shop`)).toBe(USDC))
  it('reads solana:<mint>', () => expect(extractMint(`solana:${BONK}`)).toBe(BONK))
  it('reads a GeckoTerminal link', () =>
    expect(extractMint(`https://www.geckoterminal.com/solana/tokens/${BONK}`)).toBe(BONK))
  it('rejects junk', () => {
    expect(extractMint('hello world')).toBeNull()
    expect(extractMint('')).toBeNull()
    expect(extractMint('0x6b175474e89094c44da98b954eedeac495271d0f')).toBeNull()
  })
  it('shortens addresses', () => expect(shortAddress(BONK)).toBe('DezX…B263'))
})

describe('format', () => {
  it('formats tiny memecoin prices with significant digits', () => {
    expect(formatPrice(0.00001234, 'USD')).toBe('$0.00001234')
  })
  it('formats naira with grouping', () => {
    expect(formatPrice(245000.4, 'NGN')).toBe('₦245,000')
    expect(formatPrice(1.5, 'NGN')).toBe('₦1.50')
  })
  it('handles missing values', () => expect(formatPrice(null, 'USD')).toBe('-'))
  it('compacts big numbers', () => {
    expect(formatCompact(2_500_000, 'USD')).toBe('$2.5M')
    expect(formatCompact(950, 'NGN')).toBe('₦950')
  })
  it('describes ages', () => {
    expect(formatAge(0.25)).toBe('15 minutes')
    expect(formatAge(30)).toBe('30 hours')
    expect(formatAge(24 * 10)).toBe('10 days')
  })
})
