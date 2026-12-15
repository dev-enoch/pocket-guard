import { ScrollView, StyleSheet, Text } from 'react-native'
import { Attribution, Section } from '@/components/ui'
import { colors } from '@/constants/theme'

const ROWS: [string, string][] = [
  ['Honeypot flag', '+50 - CoinGecko token info is_honeypot'],
  ['Mint authority on', '+25 - Solana mint account (mainnet RPC), CoinGecko as fallback'],
  ['Freeze authority on', '+25 - same sources'],
  ['Liquidity < $10K', '+25 (< $100K: +12) - CoinGecko pools reserve_in_usd'],
  ['First pool < 24h old', '+20 (< 7 days: +10) - pool_created_at'],
  ['Top 10 hold > 50%', '+20 (> 30%: +10) - holders.distribution_percentage'],
  ['Creator holds > 10%', '+10 - developer_holding_percentage'],
  ['Sells dominate', '+10 - pool transactions buys vs sells (1h, 24h)'],
  ['Still on bonding curve', '+10 - launchpad_details'],
  ['GT Score < 30', '+10 - gt_score'],
]

export default function AboutScreen() {
  return (
    <ScrollView style={s.screen} contentContainerStyle={s.content}>
      <Section title="How the verdict works">
        <Text style={s.p}>
          Each check adds risk points. 0-19 is “Looks OK”, 20-49 “Careful”, 50+ “High risk”. Any single red flag makes
          it at least “Careful”. If fewer than three checks have data, Pocket Guard says so instead of guessing.
        </Text>
        {ROWS.map(([a, b]) => (
          <Text key={a} style={s.p}>
            <Text style={s.b}>{a}</Text> {b}
          </Text>
        ))}
      </Section>
      <Section title="Where the data comes from">
        <Text style={s.p}>
          Prices, pools, holders, trades, charts and the naira rate come from the CoinGecko API (on-chain /
          GeckoTerminal endpoints and simple/price with vs_currency ngn), through Pocket Guard’s own proxy so no API key
          ships in the app. Mint and freeze authority are read straight from the token’s mint account on Solana mainnet.
        </Text>
        <Text style={s.p}>
          Your wallet is used only to sign a free message that unlocks your watchlist. Pocket Guard never asks you to
          send a transaction.
        </Text>
      </Section>
      <Attribution />
    </ScrollView>
  )
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  content: { padding: 16, gap: 14 },
  p: { color: colors.ink, fontSize: 14, lineHeight: 20 },
  b: { fontWeight: '800' },
})
