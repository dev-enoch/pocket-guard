import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import 'react-native-reanimated'
import { AppProviders } from '@/components/app-providers'
import { ErrorBoundary } from '@/components/error-boundary'
import { GuardProvider } from '@/components/guard-provider'
import { colors } from '@/constants/theme'
// Registers the background price-alert task at startup (required by expo-task-manager).
import '@/lib/alerts'

export default function RootLayout() {
  return (
    <ErrorBoundary>
      <AppProviders>
        <GuardProvider>
          <Stack
            screenOptions={{
              headerStyle: { backgroundColor: colors.paper },
              headerTintColor: colors.ink,
              headerTitleStyle: { fontWeight: '800' },
              headerShadowVisible: false,
              contentStyle: { backgroundColor: colors.paper },
            }}
          >
            <Stack.Screen name="index" options={{ headerShown: false }} />
            <Stack.Screen name="scan" options={{ title: 'Scan QR' }} />
            <Stack.Screen name="token/[mint]" options={{ title: 'Token' }} />
            <Stack.Screen name="alerts" options={{ title: 'Price alerts' }} />
            <Stack.Screen name="about" options={{ title: 'How it works' }} />
          </Stack>
          <StatusBar style="dark" />
        </GuardProvider>
      </AppProviders>
    </ErrorBoundary>
  )
}
