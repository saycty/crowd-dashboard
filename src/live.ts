import { useEffect, useState } from 'react'
import { io } from 'socket.io-client'
import { API_URL, getToken } from './api'

export type Alert = { id: number; action?: string; zoneName?: string; siteId?: string; severity?: string; at: number }

let alertId = 0

// Subscribes to the live occupancy + alert events for one site.
export function useLive(siteId: string | undefined) {
  const [occupancy, setOccupancy] = useState<number | null>(null)
  const [alerts, setAlerts] = useState<Alert[]>([])

  useEffect(() => {
    if (!siteId) return
    setOccupancy(null)
    setAlerts([])
    const socket = io(API_URL, { auth: (cb) => cb({ token: getToken() }) })

    socket.on('live_occupancy', (p: { siteId?: string; count?: number; occupancy?: number }) => {
      if (p.siteId && p.siteId !== siteId) return
      const n = p.occupancy ?? p.count
      if (typeof n === 'number') setOccupancy(n)
    })
    socket.on('alert', (p: Omit<Alert, 'at' | 'id'>) => {
      if (p.siteId && p.siteId !== siteId) return
      setAlerts((prev) => [{ ...p, id: ++alertId, at: Date.now() }, ...prev].slice(0, 20))
    })

    return () => {
      socket.disconnect()
    }
  }, [siteId])

  return { occupancy, alerts }
}
