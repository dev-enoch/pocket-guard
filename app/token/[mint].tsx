import { useQuery } from '@tanstack/react-query'
import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'
import { useGuard } from '@/components/guard-provider'
import { PriceChart, Range, RANGES } from '@/components/price-chart'
import { Attribution, Button, LEVEL_LABEL, Row, SampleBanner, Section, Stamp } from '@/components/ui'
import { colors, levelInk, mono } from '@/constants/theme'
import { shortAddress } from '@/lib/address'
import { coingecko } from '@/lib/coingecko'
import { formatAge, formatCompact, formatPercent, formatPrice, toNumber } from '@/lib/format'
import { loadTokenReport } from '@/lib/token-report'

export default function TokenScreen() {
  const { mint } = useLocalSearchParams<{ mint: string }>()
  const [range, setRange] = useState<Range>('7D')
  const guard = useGuard()
  const report = useQuery({ queryKey: ['report', mint], queryFn: () => loadTokenReport(mint), staleTime: 30_000 })
  const r = RANGES[range]
  const chart = useQuery({
    queryKey: ['ohlcv', mint, range],
    queryFn: () => coingecko.ohlcv(mint, r.timeframe, r.aggregate, r.limit),
    enabled: !!report.data,
  })

  if (report.isLoading) {
    return (
      <View style={[s.screen, s.center]}>
        <Stack.Screen options={{ title: 'Checking…' }} />
        <ActivityIndicator color={colors.ink} />
        <Text style={s.muted}>Reading pools, holders and authorities…</Text>
      </View>
    )
  }
  if (report.error || !report.data) {
    return (
      <View style={[s.screen, s.center]}>
        <Stack.Screen options={{ title: 'Not found' }} />
        <Text style={s.errTitle}>Could not check this token</Text>
        <Text style={s.muted}>{report.error instanceof Error ? report.error.message : 'Unknown error'}</Text>
        <Text style={[s.mono, { marginTop: 8 }]}>{mint}</Text>
        <Button title="Try again" onPress={() => report.refetch()} />
        <Attribution />
      </View>
    )
  }

  const d = report.data
  const watched = guard.isWatched(d.mint)
  const ink = levelInk(d.risk.level)

  async function onWatch() {
    try {
      await guard.toggleWatch({
        mint: d.mint,
        symbol: d.symbol,
        name: d.name,
        level: d.risk.level,
        lastPriceUsd: d.priceUsd,
      })
    } catch (e) {
      Alert.alert('Watchlist', e instanceof Error ? e.message : String(e))
    }
  }

  return (
    <ScrollView
      style={s.screen}
      contentContainerStyle={s.content}
      refreshControl={<RefreshControl refreshing={report.isRefetching} onRefresh={() => void report.refetch()} />}
    >
      <Stack.Screen options={{ title: d.symbol }} />
      <SampleBanner />

      {/* Verdict slip */}
      <View style={[s.slip, { borderColor: ink }]}>
        <View style={s.slipHead}>
          <View style={{ flex: 1 }}>
            <Text style={s.name}>{d.name}</Text>
            <Text style={s.mono}>{shortAddress(d.mint, 6)}</Text>
          </View>
          <Stamp big level={d.risk.level} label={LEVEL_LABEL[d.risk.level]} />
        </View>
        <Text style={[s.headline, { color: ink }]}>{d.risk.headline}</Text>
        <View style={s.meter}>
          <View style={[s.meterFill, { width: `${Math.max(3, d.risk.score)}%`, backgroundColor: ink }]} />
        </View>
        <Text style={s.muted}>
          Risk score {d.risk.score}/100 · {d.risk.known} of {d.risk.checks.length} checks had data
        </Text>
      </View>

      {/* Price */}
      <Section title="Price">
        <View style={s.priceRow}>
          <View>
            <Text style={s.ngn}>{formatPrice(d.priceNgn, 'NGN')}</Text>
            <Text style={s.usd}>
              {formatPrice(d.priceUsd, 'USD')}
              {d.change24h !== null ? (
                <Text style={{ color: d.change24h >= 0 ? colors.safe : colors.danger }}>
                  {'  '}
                  {formatPercent(d.change24h, true)} 24h
                </Text>
              ) : null}
            </Text>
          </View>
          {d.ngnPerUsd ? <Text style={s.fx}>$1 = {formatPrice(d.ngnPerUsd, 'NGN')}</Text> : null}
        </View>
        <PriceChart
          ohlcv={chart.data?.data.attributes.ohlcv_list}
          range={range}
          onRange={setRange}
          ngnPerUsd={d.ngnPerUsd}
        />
      </Section>

      <View style={s.actions}>
        <View style={{ flex: 1 }}>
          <Button title={watched ? 'Watching ✓' : 'Watch'} kind={watched ? 'ghost' : 'primary'} onPress={onWatch} />
        </View>
      </View>
      {guard.unlocked ? <AlertForm mint={d.mint} symbol={d.symbol} priceUsd={d.priceUsd} /> : null}

      {/* Reasons */}
      <Section title="Why this verdict">
        {d.risk.checks.map((c) => (
          <View key={c.id} style={s.check}>
            <View style={[s.dot, { backgroundColor: levelInk(c.level) }]} />
            <View style={{ flex: 1 }}>
              <Text style={s.checkLabel}>
                {c.label}
                {c.points ? <Text style={s.points}> +{c.points}</Text> : null}
              </Text>
              <Text style={s.checkReason}>{c.reason}</Text>
            </View>
          </View>
        ))}
        <Text style={s.small}>
          Authorities from{' '}
          {d.authoritySource === 'solana-rpc'
            ? 'the mint account on Solana mainnet'
            : d.authoritySource === 'coingecko'
              ? 'CoinGecko token info'
              : 'no source'}
          .{d.missing.length ? ` Not loaded: ${d.missing.join(', ')}.` : ''}
        </Text>
      </Section>

      {/* Market */}
      <Section title="Market">
        <Row label="Liquidity" value={formatCompact(d.liquidityUsd, 'USD')} />
        <Row label="24h volume" value={formatCompact(d.volume24hUsd, 'USD')} />
        <Row label="FDV" value={formatCompact(d.fdvUsd, 'USD')} />
        <Row label="Holders" value={d.holdersCount ? d.holdersCount.toLocaleString('en-US') : '—'} />
      </Section>

      <Section title="Top pools">
        {d.pools.slice(0, 5).map((p) => {
          const age = p.pool_created_at ? (d.fetchedAt - Date.parse(p.pool_created_at)) / 3600_000 : null
          const tx = p.transactions?.h24
          return (
            <View key={p.address} style={s.listRow}>
              <View style={{ flex: 1 }}>
                <Text style={s.listMain}>{p.name}</Text>
                <Text style={s.small}>
                  {formatAge(age)} old · {tx ? `${tx.buys ?? 0} buys / ${tx.sells ?? 0} sells 24h` : 'no trades'}
                </Text>
              </View>
              <Text style={s.listMain}>{formatCompact(toNumber(p.reserve_in_usd), 'USD')}</Text>
            </View>
          )
        })}
        {d.pools.length === 0 ? <Text style={s.muted}>No pools found.</Text> : null}
      </Section>

      <Section title="Top 10 holders">
        {d.holders.map((h) => (
          <View key={h.address} style={s.listRow}>
            <Text style={s.rank}>{h.rank}</Text>
            <Text style={[s.mono, { flex: 1 }]}>{h.label ?? shortAddress(h.address, 5)}</Text>
            <Text style={s.listMain}>{formatPercent(toNumber(h.percentage))}</Text>
          </View>
        ))}
        {d.holders.length === 0 ? <Text style={s.muted}>Holder list not available.</Text> : null}
      </Section>

      <Section title="Latest trades">
        {d.trades.slice(0, 10).map((t, i) => (
          <View key={i} style={s.listRow}>
            <Text style={[s.kind, { color: t.attributes.kind === 'buy' ? colors.safe : colors.danger }]}>
              {t.attributes.kind.toUpperCase()}
            </Text>
            <Text style={[s.small, { flex: 1 }]}>{new Date(t.attributes.block_timestamp).toLocaleTimeString()}</Text>
            <Text style={s.listMain}>{formatCompact(toNumber(t.attributes.volume_in_usd), 'USD')}</Text>
          </View>
        ))}
        {d.trades.length === 0 ? <Text style={s.muted}>No recent trades.</Text> : null}
      </Section>

      <Pressable onPress={() => Linking.openURL(`https://www.geckoterminal.com/solana/tokens/${d.mint}`)}>
        <Text style={s.link}>Open on GeckoTerminal ›</Text>
      </Pressable>
      <Text style={s.small}>
        Pocket Guard flags risks; it cannot prove a token is safe. Never invest more than you can afford to lose.
      </Text>
      <Attribution />
    </ScrollView>
  )
}

function AlertForm({ mint, symbol, priceUsd }: { mint: string; symbol: string; priceUsd: number | null }) {
  const { addAlert, alerts } = useGuard()
  const [value, setValue] = useState('')
  const mine = alerts.filter((a) => a.mint === mint && !a.firedAt)

  async function add(direction: 'above' | 'below') {
    const n = Number(value)
    if (!Number.isFinite(n) || n <= 0) {
      Alert.alert('Price alert', 'Enter a USD price, e.g. 0.00002')
      return
    }
    await addAlert({ mint, symbol, direction, priceUsd: n })
    setValue('')
  }

  return (
    <Section title="Price alert">
      <TextInput
        value={value}
        onChangeText={setValue}
        keyboardType="decimal-pad"
        placeholder={priceUsd ? `USD price, now ${formatPrice(priceUsd, 'USD')}` : 'USD price'}
        placeholderTextColor={colors.inkSoft}
        style={s.input}
      />
      <View style={s.actions}>
        <View style={{ flex: 1 }}>
          <Button kind="ghost" title="Alert above" onPress={() => add('above')} />
        </View>
        <View style={{ flex: 1 }}>
          <Button kind="ghost" title="Alert below" onPress={() => add('below')} />
        </View>
      </View>
      {mine.map((a) => (
        <Text key={a.id} style={s.small}>
          • When {symbol} goes {a.direction} {formatPrice(a.priceUsd, 'USD')}
        </Text>
      ))}
    </Section>
  )
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  center: { justifyContent: 'center', alignItems: 'center', padding: 24, gap: 12 },
  content: { padding: 16, gap: 14, paddingBottom: 32 },
  muted: { color: colors.inkSoft, fontSize: 13, textAlign: 'left' },
  errTitle: { fontSize: 18, fontWeight: '800', color: colors.ink },
  mono: { fontFamily: mono, color: colors.inkSoft, fontSize: 12 },
  slip: { backgroundColor: colors.card, borderWidth: 2, borderStyle: 'dashed', borderRadius: 6, padding: 16, gap: 10 },
  slipHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  name: { fontSize: 20, fontWeight: '800', color: colors.ink },
  headline: { fontSize: 16, fontWeight: '700' },
  meter: { height: 8, backgroundColor: colors.unknownBg, borderRadius: 4, overflow: 'hidden' },
  meterFill: { height: 8 },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  ngn: { fontSize: 30, fontWeight: '900', color: colors.ink },
  usd: { fontSize: 15, color: colors.inkSoft, fontWeight: '600' },
  fx: { fontSize: 12, color: colors.inkSoft },
  actions: { flexDirection: 'row', gap: 8 },
  check: { flexDirection: 'row', gap: 10, paddingVertical: 6 },
  dot: { width: 10, height: 10, borderRadius: 5, marginTop: 5 },
  checkLabel: { fontWeight: '700', color: colors.ink, fontSize: 14 },
  points: { color: colors.inkSoft, fontWeight: '600', fontSize: 12 },
  checkReason: { color: colors.ink, fontSize: 13, lineHeight: 18, marginTop: 2 },
  small: { color: colors.inkSoft, fontSize: 12, lineHeight: 17 },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: colors.rule,
  },
  listMain: { color: colors.ink, fontWeight: '700', fontSize: 14 },
  rank: { width: 20, color: colors.inkSoft, fontWeight: '700' },
  kind: { width: 40, fontWeight: '800', fontSize: 12 },
  link: { color: colors.ink, fontWeight: '700', textDecorationLine: 'underline', textAlign: 'center' },
  input: {
    borderWidth: 1.5,
    borderColor: colors.ink,
    borderRadius: 6,
    padding: 10,
    color: colors.ink,
    backgroundColor: colors.paper,
  },
})
