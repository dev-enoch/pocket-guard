// Pocket Guard CoinGecko proxy — Cloudflare Worker.
//
// The app calls  https://<your-worker>/api/v3/<coingecko path>
// The worker checks the path against an allowlist, adds the CoinGecko key from the
// COINGECKO_API_KEY secret, caches the answer at the edge, and returns it.
// The key never leaves Cloudflare: it is not in the app, the APK or the repo.

import { matchRoute } from './routes.js'

const DEFAULT_UPSTREAM = 'https://pro-api.coingecko.com/api/v3'

function json(status, body, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'access-control-allow-origin': '*',
      ...extraHeaders,
    },
  })
}

/**
 * @param {Request} request
 * @param {{ COINGECKO_API_KEY?: string, COINGECKO_BASE_URL?: string, COINGECKO_KEY_HEADER?: string }} env
 * @param {{ waitUntil?: (p: Promise<unknown>) => void }} [ctx]
 * @param {{ fetch?: typeof fetch, cache?: Cache | null }} [deps]  injectable for tests
 */
export async function handle(request, env, ctx = {}, deps = {}) {
  const doFetch = deps.fetch ?? fetch
  const cache = deps.cache !== undefined ? deps.cache : (globalThis.caches?.default ?? null)
  const url = new URL(request.url)

  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'access-control-allow-origin': '*',
        'access-control-allow-methods': 'GET, OPTIONS',
        'access-control-max-age': '86400',
      },
    })
  }
  if (url.pathname === '/health') {
    return json(200, { ok: true, keyConfigured: Boolean(env.COINGECKO_API_KEY) })
  }
  if (request.method !== 'GET') return json(405, { error: 'method_not_allowed' })
  if (!url.pathname.startsWith('/api/v3/')) return json(404, { error: 'not_found' })
  if (!env.COINGECKO_API_KEY) return json(503, { error: 'proxy_key_not_configured' })

  const path = url.pathname.slice('/api/v3'.length)
  const match = matchRoute(path, url.searchParams)
  if ('error' in match) return json(403, { error: match.error })

  const base = (env.COINGECKO_BASE_URL || DEFAULT_UPSTREAM).replace(/\/$/, '')
  const qs = match.query.toString()
  const upstreamUrl = `${base}${path}${qs ? `?${qs}` : ''}`

  // Cache key is the normalised upstream URL without the key.
  const cacheKey = new Request(`https://pocket-guard-cache${path}${qs ? `?${qs}` : ''}`)
  if (cache) {
    const hit = await cache.match(cacheKey)
    if (hit) {
      const res = new Response(hit.body, hit)
      res.headers.set('x-pocket-guard-cache', 'HIT')
      return res
    }
  }

  let upstream
  try {
    upstream = await doFetch(upstreamUrl, {
      headers: {
        accept: 'application/json',
        [env.COINGECKO_KEY_HEADER || 'x-cg-pro-api-key']: env.COINGECKO_API_KEY,
      },
    })
  } catch {
    return json(502, { error: 'upstream_unreachable' })
  }

  const body = await upstream.text()
  const res = new Response(body, {
    status: upstream.status,
    headers: {
      'content-type': upstream.headers.get('content-type') ?? 'application/json; charset=utf-8',
      'access-control-allow-origin': '*',
      'cache-control': upstream.ok ? `public, max-age=${match.route.ttl}` : 'no-store',
      'x-pocket-guard-route': match.route.name,
      'x-pocket-guard-cache': 'MISS',
    },
  })
  if (cache && upstream.ok) {
    const put = cache.put(cacheKey, res.clone())
    if (ctx.waitUntil) ctx.waitUntil(put)
    else await put
  }
  return res
}

export default {
  fetch: (request, env, ctx) => handle(request, env, ctx),
}
