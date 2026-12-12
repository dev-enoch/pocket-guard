import { BarcodeScanningResult, CameraView, useCameraPermissions } from 'expo-camera'
import { router } from 'expo-router'
import { useRef, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Button } from '@/components/ui'
import { colors } from '@/constants/theme'
import { extractMint } from '@/lib/address'

export default function ScanScreen() {
  const [permission, requestPermission] = useCameraPermissions()
  const [message, setMessage] = useState('Point at a token QR code or Solana Pay code')
  const handled = useRef(false)

  if (!permission) return <View style={s.screen} />
  if (!permission.granted) {
    return (
      <View style={[s.screen, s.center]}>
        <Text style={s.text}>Pocket Guard needs the camera only to read QR codes.</Text>
        <Button title="Allow camera" onPress={requestPermission} />
      </View>
    )
  }

  function onScan(result: BarcodeScanningResult) {
    if (handled.current) return
    const mint = extractMint(result.data)
    if (!mint) {
      setMessage('That QR code has no Solana address in it.')
      return
    }
    handled.current = true
    router.replace({ pathname: '/token/[mint]', params: { mint } })
  }

  return (
    <View style={s.screen}>
      <CameraView
        style={StyleSheet.absoluteFill}
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={onScan}
      />
      <View style={s.frame} pointerEvents="none" />
      <View style={s.footer}>
        <Text style={s.footerText}>{message}</Text>
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#000' },
  center: { justifyContent: 'center', padding: 24, gap: 16, backgroundColor: colors.paper },
  text: { color: colors.ink, fontSize: 16, textAlign: 'center' },
  frame: {
    position: 'absolute',
    top: '25%',
    left: '15%',
    width: '70%',
    aspectRatio: 1,
    borderWidth: 3,
    borderColor: colors.paper,
    borderRadius: 12,
  },
  footer: {
    position: 'absolute',
    bottom: 48,
    left: 24,
    right: 24,
    backgroundColor: colors.paper,
    padding: 12,
    borderRadius: 6,
  },
  footerText: { color: colors.ink, textAlign: 'center', fontWeight: '600' },
})
