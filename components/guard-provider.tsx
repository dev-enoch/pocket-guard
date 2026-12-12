import AsyncStorage from '@react-native-async-storage/async-storage'
import { createContext, PropsWithChildren, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { AppState } from 'react-native'
import { useSeekerWallet } from '@/components/seeker-wallet-provider'
import { checkAlerts, ensureNotificationPermission, registerBackgroundAlerts } from '@/lib/alerts'
import {
  ACTIVE_WALLET_KEY,
  extractSignature,
  OwnershipProof,
  ownershipMessage,
  PriceAlert,
  randomNonce,
  store,
  verifyOwnership,
  WatchItem,
} from '@/lib/watchlist'

interface GuardContextValue {
  wallet: string | null
  proof: OwnershipProof | null
  unlocked: boolean
  watchlist: WatchItem[]
  alerts: PriceAlert[]
  proveOwnership: () => Promise<OwnershipProof>
  lock: () => Promise<void>
  toggleWatch: (item: Omit<WatchItem, 'addedAt'>) => Promise<void>
  isWatched: (mint: string) => boolean
  addAlert: (a: Omit<PriceAlert, 'id' | 'createdAt'>) => Promise<void>
  removeAlert: (id: string) => Promise<void>
}

const GuardContext = createContext<GuardContextValue>({} as GuardContextValue)
export const useGuard = () => useContext(GuardContext)

export function GuardProvider({ children }: PropsWithChildren) {
  const { account, signMessages } = useSeekerWallet()
  const wallet = account?.address ? String(account.address) : null
  const [proof, setProof] = useState<OwnershipProof | null>(null)
  const [watchlist, setWatchlist] = useState<WatchItem[]>([])
  const [alerts, setAlerts] = useState<PriceAlert[]>([])

  useEffect(() => {
    let cancelled = false
    async function load() {
      if (!wallet) {
        setProof(null)
        setWatchlist([])
        setAlerts([])
        return
      }
      await AsyncStorage.setItem(ACTIVE_WALLET_KEY, wallet)
      const [p, w, a] = await Promise.all([store.proof(wallet), store.watchlist(wallet), store.alerts(wallet)])
      if (cancelled) return
      setProof(p)
      setWatchlist(w)
      setAlerts(a)
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [wallet])

  // Alert checks: on foreground and every 60s while open.
  useEffect(() => {
    if (!wallet || !proof) return
    const run = () =>
      checkAlerts(wallet)
        .then((n) => (n ? store.alerts(wallet).then(setAlerts) : undefined))
        .catch(() => undefined)
    run()
    const timer = setInterval(run, 60_000)
    const sub = AppState.addEventListener('change', (s) => s === 'active' && run())
    return () => {
      clearInterval(timer)
      sub.remove()
    }
  }, [wallet, proof])

  const proveOwnership = useCallback(async () => {
    if (!wallet) throw new Error('Connect a wallet first')
    const text = ownershipMessage(wallet, randomNonce(), new Date())
    const bytes = new TextEncoder().encode(text)
    const signed = await signMessages(bytes)
    const signature = extractSignature(signed, bytes)
    const verified = await verifyOwnership(wallet, bytes, signature)
    const saved = await store.saveProof(wallet, text, signature, verified)
    setProof(saved)
    return saved
  }, [wallet, signMessages])

  const lock = useCallback(async () => {
    if (!wallet) return
    await store.clearProof(wallet)
    setProof(null)
  }, [wallet])

  const toggleWatch = useCallback(
    async (item: Omit<WatchItem, 'addedAt'>) => {
      if (!wallet || !proof) throw new Error('Sign with your wallet to unlock the watchlist')
      const exists = watchlist.some((w) => w.mint === item.mint)
      const next = exists
        ? watchlist.filter((w) => w.mint !== item.mint)
        : [{ ...item, addedAt: Date.now() }, ...watchlist]
      setWatchlist(next)
      await store.setWatchlist(wallet, next)
    },
    [wallet, proof, watchlist],
  )

  const addAlert = useCallback(
    async (a: Omit<PriceAlert, 'id' | 'createdAt'>) => {
      if (!wallet || !proof) throw new Error('Sign with your wallet to unlock alerts')
      await ensureNotificationPermission()
      await registerBackgroundAlerts()
      const next = [...alerts, { ...a, id: `${Date.now()}-${Math.round(Math.random() * 1e6)}`, createdAt: Date.now() }]
      setAlerts(next)
      await store.setAlerts(wallet, next)
    },
    [wallet, proof, alerts],
  )

  const removeAlert = useCallback(
    async (id: string) => {
      if (!wallet) return
      const next = alerts.filter((a) => a.id !== id)
      setAlerts(next)
      await store.setAlerts(wallet, next)
    },
    [wallet, alerts],
  )

  const value = useMemo<GuardContextValue>(
    () => ({
      wallet,
      proof,
      unlocked: !!wallet && !!proof && proof.wallet === wallet,
      watchlist,
      alerts,
      proveOwnership,
      lock,
      toggleWatch,
      isWatched: (mint) => watchlist.some((w) => w.mint === mint),
      addAlert,
      removeAlert,
    }),
    [wallet, proof, watchlist, alerts, proveOwnership, lock, toggleWatch, addAlert, removeAlert],
  )

  return <GuardContext.Provider value={value}>{children}</GuardContext.Provider>
}
