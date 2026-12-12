// Run with: node --test proxy/test
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { handle } from '../src/worker.js'

const MINT = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263'
const env = { COINGECKO_API_KEY: 'test-key-not-real' }

function fakeFetch(calls) {
  return async (url, init) => {
    calls.push({ url, init })
    return new Response(JSON.stringify({ data: { ok: true } }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    })
  }
}

function memoryCache() {
  const store = new Map()
  return {
    store,
    async match(req) {
      const hit = store.get(req.url)
      return hit ? hit.clone() : undefined
    },
    async put(req, res) {
      store.set(req.url, res)
    },
  }
}

test('allowed route forwards with key header and caches', async () => {
  const calls = []
  const cache = memoryCache()
  const req = new Request(`https://proxy.test/api/v3/onchain/networks/solana/tokens/${MINT}/info`)
  const res = await handle(req, env, {}, { fetch: fakeFetch(calls), cache })
  assert.equal(res.status, 200)
  assert.equal(calls.length, 1)
  assert.equal(calls[0].url, `https://pro-api.coingecko.com/api/v3/onchain/networks/solana/tokens/${MINT}/info`)
  assert.equal(calls[0].init.headers['x-cg-pro-api-key'], 'test-key-not-real')
  assert.equal(res.headers.get('x-pocket-guard-cache'), 'MISS')

  const res2 = await handle(req, env, {}, { fetch: fakeFetch(calls), cache })
  assert.equal(res2.headers.get('x-pocket-guard-cache'), 'HIT')
  assert.equal(calls.length, 1, 'second call served from cache')
})

test('key is never echoed back to the client', async () => {
  const req = new Request(`https://proxy.test/api/v3/onchain/networks/solana/tokens/${MINT}`)
  const res = await handle(req, env, {}, { fetch: fakeFetch([]), cache: null })
  const text = await res.text()
  assert.ok(!text.includes('test-key-not-real'))
  for (const [, v] of res.headers) assert.ok(!v.includes('test-key-not-real'))
})

test('unknown routes are refused', async () => {
  const calls = []
  for (const p of ['/coins/markets', '/onchain/networks/eth/tokens/0xabc', '/key', `/onchain/wallets/${MINT}/pnl`]) {
    const res = await handle(
      new Request(`https://proxy.test/api/v3${p}`),
      env,
      {},
      { fetch: fakeFetch(calls), cache: null },
    )
    assert.equal(res.status, 403, p)
  }
  assert.equal(calls.length, 0)
})

test('query params outside the allowlist are dropped', async () => {
  const calls = []
  const req = new Request(
    `https://proxy.test/api/v3/onchain/networks/solana/tokens/${MINT}/ohlcv/hour?aggregate=4&limit=48&x_cg_pro_api_key=steal`,
  )
  await handle(req, env, {}, { fetch: fakeFetch(calls), cache: null })
  assert.equal(
    calls[0].url,
    `https://pro-api.coingecko.com/api/v3/onchain/networks/solana/tokens/${MINT}/ohlcv/hour?aggregate=4&limit=48`,
  )
})

test('simple/price limited to known coins and currencies', async () => {
  const ok = await handle(
    new Request('https://proxy.test/api/v3/simple/price?ids=usd-coin,solana&vs_currencies=usd,ngn'),
    env,
    {},
    { fetch: fakeFetch([]), cache: null },
  )
  assert.equal(ok.status, 200)
  const bad = await handle(
    new Request('https://proxy.test/api/v3/simple/price?ids=bitcoin&vs_currencies=usd'),
    env,
    {},
    { fetch: fakeFetch([]), cache: null },
  )
  assert.equal(bad.status, 403)
})

test('missing key gives a clear 503, not an upstream call', async () => {
  const calls = []
  const res = await handle(
    new Request(`https://proxy.test/api/v3/onchain/networks/solana/tokens/${MINT}`),
    {},
    {},
    { fetch: fakeFetch(calls), cache: null },
  )
  assert.equal(res.status, 503)
  assert.equal(calls.length, 0)
  const health = await handle(new Request('https://proxy.test/health'), {}, {}, { cache: null })
  assert.deepEqual(await health.json(), { ok: true, keyConfigured: false })
})

test('non-GET refused', async () => {
  const res = await handle(
    new Request(`https://proxy.test/api/v3/onchain/networks/solana/tokens/${MINT}`, { method: 'POST' }),
    env,
    {},
    { cache: null },
  )
  assert.equal(res.status, 405)
})
