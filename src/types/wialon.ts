// frontend/src/types/wialon.ts

export interface WialonVehicle {
  id: number
  name: string
  lat: number
  lon: number
  speed: number
  status: 'moving' | 'stopped' | 'offline'
  lastUpdate: number // Unix timestamp (seconds)
}
