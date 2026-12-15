import { Linking, Pressable, StyleSheet, Text, View } from 'react-native'
import { colors, Level, levelBg, levelInk, mono } from '@/constants/theme'
import { ATTRIBUTION, Config } from '@/lib/config'

/** Required on every screen that shows CoinGecko data. */
export function Attribution() {
  return (
    <Pressable onPress={() => Linking.openURL(ATTRIBUTION.url)} accessibilityRole="link" style={s.attr}>
      <Text style={s.attrText}>
        {ATTRIBUTION.text}
        {Config.sampleMode ? '  ·  SAMPLE DATA (no proxy set)' : ''}
      </Text>
    </Pressable>
  )
}

export function SampleBanner() {
  if (!Config.sampleMode) return null
  return (
    <View style={s.sample}>
      <Text style={s.sampleText}>SAMPLE DATA - set EXPO_PUBLIC_PROXY_URL for live CoinGecko data</Text>
    </View>
  )
}

export function Stamp({ level, label, big }: { level: Level; label: string; big?: boolean }) {
  return (
    <View style={[s.stamp, { borderColor: levelInk(level), backgroundColor: levelBg(level) }, big && s.stampBig]}>
      <Text style={[s.stampText, { color: levelInk(level) }, big && s.stampTextBig]}>{label}</Text>
    </View>
  )
}

export function Section({
  title,
  children,
  right,
}: {
  title: string
  children: React.ReactNode
  right?: React.ReactNode
}) {
  return (
    <View style={s.section}>
      <View style={s.sectionHead}>
        <Text style={s.sectionTitle}>{title.toUpperCase()}</Text>
        {right}
      </View>
      {children}
    </View>
  )
}

export function Row({ label, value, valueStyle }: { label: string; value: string; valueStyle?: object }) {
  return (
    <View style={s.row}>
      <Text style={s.rowLabel}>{label}</Text>
      <Text style={[s.rowValue, valueStyle]}>{value}</Text>
    </View>
  )
}

export function Button({
  title,
  onPress,
  kind = 'primary',
  disabled,
}: {
  title: string
  onPress: () => void
  kind?: 'primary' | 'ghost'
  disabled?: boolean
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [s.btn, kind === 'ghost' && s.btnGhost, (pressed || disabled) && { opacity: 0.6 }]}
    >
      <Text style={[s.btnText, kind === 'ghost' && { color: colors.ink }]}>{title}</Text>
    </Pressable>
  )
}

export const LEVEL_LABEL: Record<Level, string> = {
  safe: 'LOOKS OK',
  caution: 'CAREFUL',
  danger: 'HIGH RISK',
  unknown: 'UNCHECKED',
}

const s = StyleSheet.create({
  attr: { paddingVertical: 10, alignItems: 'center' },
  attrText: { color: colors.inkSoft, fontSize: 12, letterSpacing: 0.3 },
  sample: {
    backgroundColor: colors.cautionBg,
    borderColor: colors.caution,
    borderWidth: 1,
    padding: 8,
    borderRadius: 4,
  },
  sampleText: { color: colors.caution, fontSize: 11, fontWeight: '700', textAlign: 'center', fontFamily: mono },
  stamp: { borderWidth: 2, borderRadius: 4, paddingHorizontal: 8, paddingVertical: 3, alignSelf: 'flex-start' },
  stampBig: { borderWidth: 3, paddingHorizontal: 14, paddingVertical: 6, transform: [{ rotate: '-3deg' }] },
  stampText: { fontWeight: '800', fontSize: 11, letterSpacing: 1.2 },
  stampTextBig: { fontSize: 22, letterSpacing: 2 },
  section: {
    backgroundColor: colors.card,
    borderColor: colors.rule,
    borderWidth: 1,
    borderRadius: 6,
    padding: 14,
    gap: 8,
  },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { fontSize: 11, fontWeight: '800', letterSpacing: 1.5, color: colors.inkSoft },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4, gap: 12 },
  rowLabel: { color: colors.inkSoft, fontSize: 14 },
  rowValue: { color: colors.ink, fontSize: 14, fontWeight: '600', flexShrink: 1, textAlign: 'right' },
  btn: { backgroundColor: colors.ink, borderRadius: 6, paddingVertical: 14, alignItems: 'center' },
  btnGhost: { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: colors.ink },
  btnText: { color: colors.paper, fontWeight: '700', fontSize: 15 },
})
