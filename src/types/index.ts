export interface LoginResponse {
  token: string
  userId: number
  name: string
  email: string
  role: UserRole
  orgId?: number | null
  modules: string[]
  districts: string[]
  canViewAttenxPii: boolean
}

export type UserRole = 'developer' | 'superadmin' | 'admin' | 'operator' | 'viewer' | 'orgresponsible'

export interface User {
  id: number
  name: string
  email: string
  role: UserRole
  orgId?: number
  isActive: boolean
  isDeleted?: boolean
  createdDate?: string
  editedDate?: string
  organization?: { id: number; name: string } | null
  modules?: string[]
  districts?: string[]
  canViewAttenxPii?: boolean
}

export interface PagedResult<T> {
  items: T[]
  totalCount: number
  page: number
  pageSize: number
  totalPages: number
}

export interface OrgType {
  id: number
  name: string
  icon: string | null    // backendda nullable — DB'dagi eski yozuvlarda bo'sh bo'lishi mumkin
  color: string | null
  isCitizenFacing: boolean
  sector: string
}

export interface Organization {
  id: number
  name: string
  fullName: string | null
  district?: string | null
  address: string | null
  phone: string | null
  responsible: string | null
  latitude: number | null
  longitude: number | null
  telegramChatId: number | null
  isActive: boolean
  isDeleted?: boolean
  createdDate?: string
  editedDate?: string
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
  isDeleted?: boolean
  createdDate?: string
  editedDate?: string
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
  isDeleted?: boolean
  createdDate?: string
  editedDate?: string
  building: { id: number; name: string; orgName: string | null } | null
  sensorsCount: number
  activeSensors: number
}

export type SensorType = 'DHT22' | 'SoilMoisture' | 'WaterTemp' | 'Gas'

// Matches SensorDto from backend
export interface Sensor {
  id: number
  roomId: number | null
  roomName: string | null
  buildingName: string | null
  orgName: string | null
  serialNumber: string
  nvsSecret?: string
  sensorType: SensorType
  token: string
  locationDesc: string | null
  isActive: boolean
  isDeleted?: boolean
  createdDate?: string
  editedDate?: string
  installedAt: string
  lastSeenAt: string | null
  isOnline: boolean
  latestTemp: number | null
  latestHumidity: number | null
  latestSoilMoisture: number | null
  latestWaterTemperature: number | null
  latestGasLevel: number | null
  latestReadingAt: string | null
}

export interface SensorLatest {
  sensorId: number
  sensorType: SensorType
  temperature: number | null
  humidity: number | null
  soilMoisture: number | null
  waterTemperature: number | null
  gasLevel: number | null
  recordedAt: string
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
