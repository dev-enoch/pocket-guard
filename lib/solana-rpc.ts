// Read-only mainnet RPC: the mint account is the source of truth for mint/freeze authority.
import { Config } from './config'

export interface MintAuthorities {
  mintAuthority: string | null
  freezeAuthority: string | null
  supply: string | null
  decimals: number | null
  program: 'spl-token' | 'spl-token-2022' | string
}

export async function fetchMintAuthorities(mint: string): Promise<MintAuthorities | null> {
  if (Config.sampleMode) return null
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 12_000)
  try {
    const res = await fetch(Config.mainnetRpc, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'getAccountInfo',
        params: [mint, { encoding: 'jsonParsed', commitment: 'confirmed' }],
      }),
      signal: controller.signal,
    })
    if (!res.ok) return null
    const json = await res.json()
    return parseMintAccount(json?.result?.value)
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

export function parseMintAccount(value: unknown): MintAuthorities | null {
  const v = value as { data?: { program?: string; parsed?: { type?: string; info?: Record<string, unknown> } } } | null
  const parsed = v?.data?.parsed
  if (!parsed || parsed.type !== 'mint' || !parsed.info) return null
  const info = parsed.info
  return {
    mintAuthority: (info.mintAuthority as string | null) ?? null,
    freezeAuthority: (info.freezeAuthority as string | null) ?? null,
    supply: (info.supply as string) ?? null,
    decimals: typeof info.decimals === 'number' ? info.decimals : null,
    program: v?.data?.program ?? 'unknown',
  }
}
