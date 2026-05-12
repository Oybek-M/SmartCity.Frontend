// frontend/src/hooks/useWialon.ts
import { useEffect, useRef, useState } from 'react'
import * as signalR from '@microsoft/signalr'
import type { WialonVehicle } from '../types/wialon'

const HUB_URL = '/hubs/wialon'

export function useWialon() {
  const [vehicles,  setVehicles]  = useState<WialonVehicle[]>([])
  const [connected, setConnected] = useState(false)
  const [error,     setError]     = useState<string | null>(null)
  const connRef  = useRef<signalR.HubConnection | null>(null)
  // React StrictMode da effects 2 marta ishlaydi — faqat bitta connection
  const activeRef = useRef(false)

  useEffect(() => {
    // StrictMode ikkinchi mount da eski connection hali to'xtatilmagan bo'lishi mumkin
    if (activeRef.current) return
    activeRef.current = true

    const conn = new signalR.HubConnectionBuilder()
      .withUrl(HUB_URL, {
        accessTokenFactory: () => localStorage.getItem('token') ?? '',
      })
      .withAutomaticReconnect([0, 2000, 5000, 10000, 30000])
      .configureLogging(signalR.LogLevel.Error)   // Warning → Error (console shovqinini kamaytirish)
      .build()

    conn.on('ReceiveVehicles', (data: WialonVehicle[]) => {
      // Bo'sh array kelganda eski ma'lumotlarni saqlaymiz (EID muddati tugagan bo'lishi mumkin)
      if (data.length > 0) {
        setVehicles(data)
        setError(null)
      }
    })

    conn.onclose(() => setConnected(false))
    conn.onreconnecting(() => setConnected(false))
    conn.onreconnected(() => { setConnected(true); setError(null) })

    conn.start()
      .then(() => { setConnected(true); setError(null) })
      .catch(err => {
        console.error('Wialon SignalR ulanish xatosi:', err)
        setError("Wialon ga ulanib bo'lmadi")
        setConnected(false)
      })

    connRef.current = conn

    return () => {
      activeRef.current = false
      conn.stop().catch(() => {})
    }
  }, [])

  return { vehicles, connected, error }
}
