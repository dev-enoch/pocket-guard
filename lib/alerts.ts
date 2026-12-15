// Local price alerts: checked every minute while the app is open, on foreground,
// and by an OS background task (best effort, ~15 min minimum on Android).
import AsyncStorage from '@react-native-async-storage/async-storage'
import * as BackgroundTask from 'expo-background-task'
import * as Notifications from 'expo-notifications'
import * as TaskManager from 'expo-task-manager'
import { coingecko } from './coingecko'
import { formatPrice, toNumber } from './format'
import { ACTIVE_WALLET_KEY, dueAlerts, store } from './watchlist'

export const ALERT_TASK = 'pocket-guard-price-alerts'

try {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  })
} catch {
  // Notifications are best effort; never block launch.
}

export async function ensureNotificationPermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync()
  if (current.granted) return true
  const asked = await Notifications.requestPermissionsAsync()
  if (asked.granted) {
    await Notifications.setNotificationChannelAsync('price-alerts', {
      name: 'Price alerts',
      importance: Notifications.AndroidImportance.HIGH,
    })
  }
  return asked.granted
}

/** Fetch current prices for this wallet's alerts and notify for any that crossed. Returns how many fired. */
export async function checkAlerts(wallet?: string | null): Promise<number> {
  const owner = wallet ?? (await AsyncStorage.getItem(ACTIVE_WALLET_KEY))
  if (!owner) return 0
  const alerts = await store.alerts(owner)
  const open = alerts.filter((a) => !a.firedAt)
  if (!open.length) return 0
  const mints = Array.from(new Set(open.map((a) => a.mint))).slice(0, 30)
  const res = await coingecko.tokenPrices(mints)
  const prices: Record<string, number> = {}
  for (const [mint, value] of Object.entries(res.data.attributes.token_prices ?? {})) {
    const n = toNumber(value)
    if (n !== null) prices[mint] = n
  }
  const due = dueAlerts(open, prices)
  for (const a of due) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: `${a.symbol} is ${a.direction} ${formatPrice(a.priceUsd, 'USD')}`,
        body: `Now ${formatPrice(prices[a.mint], 'USD')}. Tap to re-check the verdict before you act. Data by CoinGecko API.`,
        data: { mint: a.mint },
      },
      trigger: null,
    })
  }
  if (due.length) {
    const firedIds = new Set(due.map((a) => a.id))
    await store.setAlerts(
      owner,
      alerts.map((a) => (firedIds.has(a.id) ? { ...a, firedAt: Date.now() } : a)),
    )
  }
  return due.length
}

try {
  TaskManager.defineTask(ALERT_TASK, async () => {
    try {
      await checkAlerts()
      return BackgroundTask.BackgroundTaskResult.Success
    } catch {
      return BackgroundTask.BackgroundTaskResult.Failed
    }
  })
} catch {
  // Background task registration is best effort; never block launch.
}

export async function registerBackgroundAlerts() {
  try {
    const status = await BackgroundTask.getStatusAsync()
    if (status !== BackgroundTask.BackgroundTaskStatus.Available) return
    if (!(await TaskManager.isTaskRegisteredAsync(ALERT_TASK))) {
      await BackgroundTask.registerTaskAsync(ALERT_TASK, { minimumInterval: 15 })
    }
  } catch {
    // Background work is best effort; foreground checks still run.
  }
}
