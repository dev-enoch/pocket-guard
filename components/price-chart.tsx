import { useMemo, useState } from 'react'
import { LayoutChangeEvent, Pressable, StyleSheet, Text, View } from 'react-native'
import Svg, { Line, Path } from 'react-native-svg'
import { colors } from '@/constants/theme'
import { formatPercent, formatPrice } from '@/lib/format'

export type Range = '24H' | '7D' | '30D'
export const RANGES: Record<Range, { timeframe: 'minute' | 'hour' | 'day'; aggregate: number; limit: number }> = {
  '24H': { timeframe: 'minute', aggregate: 15, limit: 96 },
  '7D': { timeframe: 'hour', aggregate: 4, limit: 42 },
  '30D': { timeframe: 'day', aggregate: 1, limit: 30 },
}

/** ohlcv_list rows are [timestamp, open, high, low, close, volume], newest first. */
export function PriceChart({
  ohlcv,
  range,
  onRange,
  ngnPerUsd,
}: {
  ohlcv: number[][] | undefined
  range: Range
  onRange: (r: Range) => void
  ngnPerUsd: number | null
}) {
  const [width, setWidth] = useState(0)
  const height = 150
  const points = useMemo(
    () =>
      (ohlcv ?? [])
        .slice()
        .sort((a, b) => a[0] - b[0])
        .map((r) => r[4]),
    [ohlcv],
  )
  const first = points[0]
  const last = points[points.length - 1]
  const change = first && last ? ((last - first) / first) * 100 : null
  const up = (change ?? 0) >= 0
  const path = useMemo(() => {
    if (points.length < 2 || !width) return ''
    const min = Math.min(...points)
    const max = Math.max(...points)
    const span = max - min || max || 1
    return points
      .map((p, i) => {
        const x = (i / (points.length - 1)) * width
        const y = height - 8 - ((p - min) / span) * (height - 16)
        return `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`
      })
      .join(' ')
  }, [points, width])

  return (
    <View style={{ gap: 8 }}>
      <View style={s.head}>
        <Text style={[s.change, { color: up ? colors.safe : colors.danger }]}>
          {range} {formatPercent(change, true)}
        </Text>
        <View style={s.tabs}>
          {(Object.keys(RANGES) as Range[]).map((r) => (
            <Pressable key={r} onPress={() => onRange(r)} style={[s.tab, r === range && s.tabOn]}>
              <Text style={[s.tabText, r === range && s.tabTextOn]}>{r}</Text>
            </Pressable>
          ))}
        </View>
      </View>
      <View style={{ height }} onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}>
        {path ? (
          <Svg width={width} height={height}>
            <Line x1={0} x2={width} y1={height - 1} y2={height - 1} stroke={colors.rule} strokeWidth={1} />
            <Path d={path} stroke={up ? colors.safe : colors.danger} strokeWidth={2} fill="none" />
          </Svg>
        ) : (
          <Text style={s.empty}>{ohlcv ? 'Not enough trades to draw a chart.' : 'Loading chart…'}</Text>
        )}
      </View>
      {last ? (
        <Text style={s.foot}>
          Low {formatPrice(Math.min(...points), 'USD')} · High {formatPrice(Math.max(...points), 'USD')}
          {ngnPerUsd ? ` · Now ${formatPrice(last * ngnPerUsd, 'NGN')}` : ''}
        </Text>
      ) : null}
    </View>
  )
}

const s = StyleSheet.create({
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  change: { fontWeight: '700', fontSize: 14 },
  tabs: { flexDirection: 'row', gap: 4 },
  tab: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 4, borderWidth: 1, borderColor: colors.rule },
  tabOn: { backgroundColor: colors.ink, borderColor: colors.ink },
  tabText: { fontSize: 12, fontWeight: '700', color: colors.inkSoft },
  tabTextOn: { color: colors.paper },
  empty: { color: colors.inkSoft, textAlign: 'center', marginTop: 60 },
  foot: { color: colors.inkSoft, fontSize: 12 },
})
