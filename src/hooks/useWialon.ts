// frontend/src/hooks/useWialon.ts
import { useEffect, useRef, useState } from 'react'
import * as signalR from '@microsoft/signalr'
import type { WialonVehicle } from '../types/wialon'

const HUB_URL = '/hubs/wialon'

// Backend restart bo'lsa avto qayta ulanish uchun kechikish (ms)
const RECONNECT_DELAYS = [3_000, 5_000, 10_000, 15_000, 30_000, 60_000]

export function useWialon() {
  const [vehicles,  setVehicles]  = useState<WialonVehicle[]>([])
  const [connected, setConnected] = useState(false)
  const [error,     setError]     = useState<string | null>(null)

  const connRef    = useRef<signalR.HubConnection | null>(null)
  const activeRef  = useRef(false)   // StrictMode guard
  const retryRef   = useRef<ReturnType<typeof setTimeout> | null>(null)
  const retryCount = useRef(0)

  useEffect(() => {
    if (activeRef.current) return
    activeRef.current = true

    // ── Connection yaratish ──────────────────────────────────────────
    const conn = new signalR.HubConnectionBuilder()
      .withUrl(HUB_URL, {
        accessTokenFactory: () => localStorage.getItem('token') ?? '',
      })
      .withAutomaticReconnect([0, 2_000, 5_000, 10_000, 30_000])
      .configureLogging(signalR.LogLevel.None)
      .build()

    connRef.current = conn

    // ── Eventlar ─────────────────────────────────────────────────────
    conn.on('ReceiveVehicles', (data: WialonVehicle[]) => {
      if (data.length > 0) {
        setVehicles(data)
        setError(null)
      }
    })

    conn.onreconnecting(() => setConnected(false))
    conn.onreconnected(() => {
      setConnected(true)
      setError(null)
      retryCount.current = 0
    })

    // onclose: withAutomaticReconnect tugaganida yoki start() fail bo'lganda
    // Manual retry bilan davom etamiz
    conn.onclose(() => {
      setConnected(false)
      scheduleRetry()
    })

    // ── Manual retry logikasi ─────────────────────────────────────────
    function scheduleRetry() {
      if (!activeRef.current) return
      const delay = RECONNECT_DELAYS[Math.min(retryCount.current, RECONNECT_DELAYS.length - 1)]
      retryRef.current = setTimeout(() => tryStart(), delay)
    }

    async function tryStart() {
      if (!activeRef.current) return
      if (conn.state !== signalR.HubConnectionState.Disconnected) return
      try {
        await conn.start()
        setConnected(true)
        setError(null)
        retryCount.current = 0
      } catch (err: any) {
        // StrictMode abort — ignore
        const isAbort = err?.name === 'AbortError' || err?.message?.includes('stopped during negotiation')
        if (isAbort || !activeRef.current) return
        retryCount.current++
        scheduleRetry() // keyingi urinish
      }
    }

    // ── Birinchi ulanish ─────────────────────────────────────────────
    conn.start()
      .then(() => {
        setConnected(true)
        setError(null)
        retryCount.current = 0
      })
      .catch((err: any) => {
        const isAbort = err?.name === 'AbortError' || err?.message?.includes('stopped during negotiation')
        if (isAbort || !activeRef.current) return
        retryCount.current++
        scheduleRetry() // avto qayta urinish
      })

    // ── Cleanup ──────────────────────────────────────────────────────
    return () => {
      activeRef.current = false
      if (retryRef.current) clearTimeout(retryRef.current)
      conn.stop().catch(() => {})
    }
  }, [])

  return { vehicles, connected, error }
}
