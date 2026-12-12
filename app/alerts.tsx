import { router } from 'expo-router'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useGuard } from '@/components/guard-provider'
import { Attribution, Button, Section } from '@/components/ui'
import { colors } from '@/constants/theme'
import { checkAlerts } from '@/lib/alerts'
import { formatPrice } from '@/lib/format'

export default function AlertsScreen() {
  const { alerts, removeAlert, unlocked, wallet } = useGuard()
  if (!unlocked) {
    return (
      <View style={[s.screen, { padding: 24 }]}>
        <Text style={s.text}>Sign with your wallet on the home screen to see your alerts.</Text>
      </View>
    )
  }
  const open = alerts.filter((a) => !a.firedAt)
  const fired = alerts.filter((a) => a.firedAt)
  return (
    <ScrollView style={s.screen} contentContainerStyle={s.content}>
      <Section title={`Active (${open.length})`}>
        {open.length === 0 ? <Text style={s.muted}>No active alerts. Open a token to add one.</Text> : null}
        {open.map((a) => (
          <View key={a.id} style={s.row}>
            <Pressable
              style={{ flex: 1 }}
              onPress={() => router.push({ pathname: '/token/[mint]', params: { mint: a.mint } })}
            >
              <Text style={s.text}>
                {a.symbol} {a.direction} {formatPrice(a.priceUsd, 'USD')}
              </Text>
            </Pressable>
            <Pressable onPress={() => removeAlert(a.id)} accessibilityLabel="Delete alert">
              <Text style={s.remove}>Remove</Text>
            </Pressable>
          </View>
        ))}
      </Section>
      {fired.length ? (
        <Section title="Triggered">
          {fired.map((a) => (
            <View key={a.id} style={s.row}>
              <Text style={[s.muted, { flex: 1 }]}>
                {a.symbol} went {a.direction} {formatPrice(a.priceUsd, 'USD')} · {new Date(a.firedAt!).toLocaleString()}
              </Text>
              <Pressable onPress={() => removeAlert(a.id)}>
                <Text style={s.remove}>Clear</Text>
              </Pressable>
            </View>
          ))}
        </Section>
      ) : null}
      <Button kind="ghost" title="Check prices now" onPress={() => checkAlerts(wallet).catch(() => undefined)} />
      <Text style={s.muted}>
        Checked every minute while the app is open and in the background roughly every 15 minutes (Android decides the
        exact time).
      </Text>
      <Attribution />
    </ScrollView>
  )
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  content: { padding: 16, gap: 14 },
  text: { color: colors.ink, fontSize: 15, fontWeight: '600' },
  muted: { color: colors.inkSoft, fontSize: 13 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: colors.rule,
    gap: 8,
  },
  remove: { color: colors.danger, fontWeight: '700' },
})
