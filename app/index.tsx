import * as Clipboard from 'expo-clipboard'
import { router } from 'expo-router'
import { useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useGuard } from '@/components/guard-provider'
import { Attribution, Button, LEVEL_LABEL, SampleBanner, Section, Stamp } from '@/components/ui'
import { WalletCard } from '@/components/wallet-card'
import { colors, Level, mono } from '@/constants/theme'
import { extractMint, shortAddress } from '@/lib/address'
import { Config } from '@/lib/config'
import { SAMPLE_MINTS } from '@/lib/sample-data'

const EXAMPLES = Config.sampleMode
  ? [
      ['BONK', SAMPLE_MINTS.BONK],
      ['Risky sample', SAMPLE_MINTS.RISKY],
    ]
  : [
      ['BONK', SAMPLE_MINTS.BONK],
      ['JUP', 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN'],
      ['WIF', 'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm'],
    ]

export default function HomeScreen() {
  const [input, setInput] = useState('')
  const [error, setError] = useState<string | null>(null)
  const { unlocked, watchlist, wallet } = useGuard()

  function check(raw = input) {
    const mint = extractMint(raw)
    if (!mint) {
      setError('That is not a Solana token address. Paste the mint (contract) address.')
      return
    }
    setError(null)
    router.push({ pathname: '/token/[mint]', params: { mint } })
  }

  async function paste() {
    const text = await Clipboard.getStringAsync()
    setInput(text)
    if (extractMint(text)) check(text)
  }

  return (
    <SafeAreaView style={s.screen} edges={['top']}>
      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        <View>
          <Text style={s.brand}>POCKET GUARD</Text>
          <Text style={s.tagline}>Scan a Solana token before you buy it.</Text>
        </View>
        <SampleBanner />

        <View style={s.checkCard}>
          <TextInput
            value={input}
            onChangeText={setInput}
            placeholder="Paste token mint address"
            placeholderTextColor={colors.inkSoft}
            autoCapitalize="none"
            autoCorrect={false}
            style={s.input}
            onSubmitEditing={() => check()}
            accessibilityLabel="Token mint address"
          />
          {error ? <Text style={s.error}>{error}</Text> : null}
          <Button title="Check token" onPress={() => check()} />
          <View style={s.btnRow}>
            <View style={{ flex: 1 }}>
              <Button kind="ghost" title="Paste" onPress={paste} />
            </View>
            <View style={{ flex: 1 }}>
              <Button kind="ghost" title="Scan QR" onPress={() => router.push('/scan')} />
            </View>
          </View>
          <Text style={s.hint}>
            Try:{' '}
            {EXAMPLES.map(([label, mint], i) => (
              <Text key={mint}>
                {i ? '  ·  ' : ''}
                <Text style={s.link} onPress={() => check(mint)}>
                  {label}
                </Text>
              </Text>
            ))}
          </Text>
        </View>

        <WalletCard />

        <Section
          title="Your watchlist"
          right={
            unlocked ? (
              <Pressable onPress={() => router.push('/alerts')}>
                <Text style={s.link}>Alerts ›</Text>
              </Pressable>
            ) : null
          }
        >
          {!wallet ? (
            <Text style={s.muted}>Connect your wallet to start a watchlist.</Text>
          ) : !unlocked ? (
            <Text style={s.muted}>Locked. Sign with your wallet above to open it.</Text>
          ) : watchlist.length === 0 ? (
            <Text style={s.muted}>Empty. Check a token and tap “Watch”.</Text>
          ) : (
            watchlist.map((w) => (
              <Pressable
                key={w.mint}
                style={s.watchRow}
                onPress={() => router.push({ pathname: '/token/[mint]', params: { mint: w.mint } })}
              >
                <View>
                  <Text style={s.watchSym}>{w.symbol}</Text>
                  <Text style={s.watchAddr}>{shortAddress(w.mint, 5)}</Text>
                </View>
                {w.level ? <Stamp level={w.level as Level} label={LEVEL_LABEL[w.level as Level]} /> : null}
              </Pressable>
            ))
          )}
        </Section>

        <Pressable onPress={() => router.push('/about')}>
          <Text style={[s.link, { textAlign: 'center' }]}>How the verdict works</Text>
        </Pressable>
        <Attribution />
      </ScrollView>
    </SafeAreaView>
  )
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  content: { padding: 16, gap: 14, paddingBottom: 32 },
  brand: { fontSize: 26, fontWeight: '900', letterSpacing: 3, color: colors.ink },
  tagline: { color: colors.inkSoft, marginTop: 2, fontSize: 14 },
  checkCard: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.rule,
    borderRadius: 6,
    padding: 14,
    gap: 10,
  },
  input: {
    borderWidth: 1.5,
    borderColor: colors.ink,
    borderRadius: 6,
    padding: 12,
    fontFamily: mono,
    fontSize: 13,
    color: colors.ink,
    backgroundColor: colors.paper,
  },
  error: { color: colors.danger, fontSize: 13 },
  btnRow: { flexDirection: 'row', gap: 8 },
  hint: { color: colors.inkSoft, fontSize: 13 },
  link: { color: colors.ink, fontWeight: '700', textDecorationLine: 'underline' },
  muted: { color: colors.inkSoft, fontSize: 13 },
  watchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: colors.rule,
  },
  watchSym: { fontWeight: '800', color: colors.ink, fontSize: 15 },
  watchAddr: { fontFamily: mono, color: colors.inkSoft, fontSize: 12 },
})
