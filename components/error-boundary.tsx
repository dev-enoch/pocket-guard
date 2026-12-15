import { Component, PropsWithChildren } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { colors } from '@/constants/theme'

interface State {
  error: Error | null
}

/** Last-resort boundary: show a recoverable screen instead of closing on launch. */
export class ErrorBoundary extends Component<PropsWithChildren, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <View style={s.screen}>
        <Text style={s.brand}>POCKET GUARD</Text>
        <Text style={s.body}>
          Something failed while starting. Tap retry - if it keeps happening, reinstall the latest APK.
        </Text>
        <Pressable style={s.button} onPress={() => this.setState({ error: null })}>
          <Text style={s.buttonText}>Retry</Text>
        </Pressable>
      </View>
    )
  }
}

const s = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.paper,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 16,
  },
  brand: { fontSize: 28, fontWeight: '900', color: colors.ink, letterSpacing: 1 },
  body: { fontSize: 16, color: colors.ink, textAlign: 'center' },
  button: { backgroundColor: colors.ink, paddingHorizontal: 28, paddingVertical: 14, borderRadius: 10 },
  buttonText: { color: colors.paper, fontWeight: '800', fontSize: 16 },
})
