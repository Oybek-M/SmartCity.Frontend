export interface LoginResponse {
  token: string
  user: User
}

export interface User {
  id: number
  email: string
  fullName: string
  role: 'admin' | 'operator' | 'viewer'
  organizationId: number
}

export interface OrgType {
  id: number
  name: string
  icon: string | null
  color: string | null
}

export interface Organization {
  id: number
  name: string
  fullName: string | null
  address: string | null
  phone: string | null
  responsible: string | null
  latitude: number | null
  longitude: number | null
  isActive: boolean
  createdAt: string
  type: OrgType | null
  buildingsCount: number
  totalSensors: number
  activeSensors: number
}

export interface Building {
  id: number
  orgId: number
  name: string
  floors: number
  totalRooms: number | null
  yearBuilt: number | null
  isActive: boolean
  organization: { id: number; name: string; type: { id: number; name: string; icon: string | null; color: string | null } } | null
  roomsCount: number
  totalSensors: number
  activeSensors: number
}

export interface Room {
  id: number
  buildingId: number
  name: string
  floor: number
  roomNumber: string | null
  areaM2: number | null
  roomType: string | null
  capacity: number | null
  isActive: boolean
  building: { id: number; name: string; orgName: string | null } | null
  sensorsCount: number
  activeSensors: number
}

// Matches SensorDto from backend
export interface Sensor {
  id: number
  roomId: number
  roomName: string | null
  buildingName: string | null
  orgName: string | null
  serialNumber: string
  model: string
  token: string
  locationDesc: string | null
  isActive: boolean
  installedAt: string
  lastSeenAt: string | null
  isOnline: boolean
}

export interface Alert {
  id: number
  sensorId: number
  sensorName: string
  buildingName: string
  type: string
  message: string
  severity: 'low' | 'medium' | 'high' | 'critical'
  isResolved: boolean
  createdAt: string
  resolvedAt: string | null
}

// Matches DashboardEndpoints GetStats response
export interface DashboardStats {
  organizations: { total: number }
  buildings: { total: number }
  rooms: { total: number }
  sensors: {
    total: number
    online: number
    offline: number
    onlinePercent: number
  }
  alerts: {
    active: number
    critical: number
  }
  last24h: {
    avgTemperature: number | null
    avgHumidity: number | null
    readingsCount: number
  }
  generatedAt: string
}

export interface MapMarker {
  id: number
  name: string
  latitude: number | null
  longitude: number | null
  type: { name: string; icon: string | null; color: string | null }
  totalSensors: number
  onlineSensors: number
  status: 'ok' | 'warning' | 'critical' | 'no-sensors'
}
