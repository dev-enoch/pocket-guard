import { SeekerConnectButton, SeekerConnectError } from '@solana-mobile/seeker-connect-react-native'
import { useState } from 'react'
import { Alert, StyleSheet, Text, View } from 'react-native'
import { useGuard } from '@/components/guard-provider'
import { useSeekerWallet } from '@/components/seeker-wallet-provider'
import { Button } from '@/components/ui'
import { colors, mono } from '@/constants/theme'
import { shortAddress } from '@/lib/address'

/** Connect (Mobile Wallet Adapter via Seeker Connect) → sign ownership message → unlocked. */
export function WalletCard() {
  const { account, connect, disconnect } = useSeekerWallet()
  const { unlocked, proof, proveOwnership, lock } = useGuard()
  const [busy, setBusy] = useState(false)

  async function run(fn: () => Promise<unknown>) {
    setBusy(true)
    try {
      await fn()
    } catch (e) {
      if (e instanceof SeekerConnectError && e.code === 'authorization-declined') return
      Alert.alert('Wallet', e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }

  if (!account) {
    return (
      <View style={s.card}>
        <Text style={s.title}>Your wallet</Text>
        <Text style={s.body}>Connect to keep a private watchlist and price alerts tied to your wallet.</Text>
        <SeekerConnectButton
          accessibilityLabel="Connect with Seeker"
          style={{ height: 56 }}
          enabled={!busy}
          theme="light"
          onPress={() => run(connect)}
        />
      </View>
    )
  }

  return (
    <View style={s.card}>
      <View style={s.rowBetween}>
        <View>
          <Text style={s.title}>Wallet connected</Text>
          <Text style={s.addr}>{shortAddress(String(account.address), 6)}</Text>
        </View>
        <Text
          style={[
            s.badge,
            { color: unlocked ? colors.safe : colors.caution, borderColor: unlocked ? colors.safe : colors.caution },
          ]}
        >
          {unlocked ? (proof?.verified ? 'SIGNED ✓ VERIFIED' : 'SIGNED ✓') : 'LOCKED'}
        </Text>
      </View>
      {unlocked ? (
        <View style={s.actions}>
          <Button kind="ghost" title="Lock" onPress={() => run(lock)} disabled={busy} />
          <Button kind="ghost" title="Disconnect" onPress={() => run(disconnect)} disabled={busy} />
        </View>
      ) : (
        <>
          <Text style={s.body}>Sign a free message to prove this wallet is yours. No transaction, no SOL.</Text>
          <Button
            title={busy ? 'Waiting for wallet…' : 'Sign to unlock watchlist'}
            onPress={() => run(proveOwnership)}
            disabled={busy}
          />
          <Button kind="ghost" title="Disconnect" onPress={() => run(disconnect)} disabled={busy} />
        </>
      )}
    </View>
  )
}

const s = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.rule,
    borderRadius: 6,
    padding: 14,
    gap: 10,
  },
  title: { fontSize: 15, fontWeight: '700', color: colors.ink },
  body: { color: colors.inkSoft, fontSize: 13, lineHeight: 18 },
  addr: { fontFamily: mono, color: colors.ink, marginTop: 2 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  badge: {
    borderWidth: 1.5,
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  actions: { gap: 8 },
})
