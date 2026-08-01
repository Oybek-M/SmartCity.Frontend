import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import Layout from './components/Layout'
import ProtectedRoute from './components/ProtectedRoute'
import LoginPage from './pages/LoginPage'
import DashboardPage from './pages/DashboardPage'
import OrganizationsPage from './pages/OrganizationsPage'
import BuildingsPage from './pages/BuildingsPage'
import RoomsPage from './pages/RoomsPage'
import SensorsPage from './pages/SensorsPage'
import AlertsPage from './pages/AlertsPage'
import UsersPage from './pages/UsersPage'
import ArchivePage from './pages/ArchivePage'
import OrganizationDetailPage from './pages/OrganizationDetailPage'
import NavSettingsPage from './pages/NavSettingsPage'
import MapPage from './pages/MapPage'
import ReportsPage from './pages/ReportsPage'
import SettingsPlaceholderPage from './pages/SettingsPlaceholderPage'
import WialonSettingsPage from './pages/WialonSettingsPage'
import ModulesPage from './pages/ModulesPage'
import TozaHududPage from './pages/TozaHududPage'
import ObodonlashtirishPage from './pages/ObodonlashtirishPage'
import EmployeesPage from './pages/EmployeesPage'
import InfratuzilmaPage from './pages/InfratuzilmaPage'
import AtrOfMuhitPage from './pages/AtrOfMuhitPage'
import CameraPage from './pages/CameraPage'
import MobilePage from './pages/MobilePage'
import MyDistrictPage from './pages/MyDistrictPage'
import BilimMarkaziPage from './pages/BilimMarkaziPage'
import MurojaatPage from './pages/MurojaatPage'
import YolHarakatiPage from './pages/YolHarakatiPage'
import AiAssistantPage from './pages/AiAssistantPage'
import FarovonHayotPage from './pages/FarovonHayotPage'
import MfyBoshqaruvPage from './pages/MfyBoshqaruvPage'
import NoroziKayfiyatPage from './pages/NoroziKayfiyatPage'
import OrgTypesPage from './pages/OrgTypesPage'

const qc = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 10_000 } },
})

const adminRoles = ['developer', 'superadmin', 'admin']

export default function App() {
  return (
    <QueryClientProvider client={qc}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          {/* ── Module pages (with Layout sidebar) ── */}
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route index                  element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard"      element={<DashboardPage />} />
            <Route path="modules"        element={<ModulesPage />} />
            <Route path="map"            element={<ProtectedRoute module="hudud"><MapPage /></ProtectedRoute>} />
            <Route path="organizations"  element={<ProtectedRoute module="infrastructure"><OrganizationsPage /></ProtectedRoute>} />
            <Route path="organizations/:id" element={<ProtectedRoute module="infrastructure"><OrganizationDetailPage /></ProtectedRoute>} />
            <Route path="buildings"      element={<BuildingsPage />} />
            <Route path="rooms"          element={<RoomsPage />} />
            <Route path="sensors"        element={<SensorsPage />} />
            <Route path="alerts"         element={<ProtectedRoute module="alerts"><AlertsPage /></ProtectedRoute>} />
            <Route path="reports"        element={<ProtectedRoute module="reports"><ReportsPage /></ProtectedRoute>} />
            <Route path="issiqlik-nazorati" element={<Navigate to="/atrof-muhit?tab=issiqlik" replace />} />
            <Route path="toza-hudud"        element={<ProtectedRoute module="hudud"><TozaHududPage /></ProtectedRoute>} />
            <Route path="obodonlashtirish"  element={<ProtectedRoute module="hudud"><ObodonlashtirishPage /></ProtectedRoute>} />
            <Route path="employees"          element={<ProtectedRoute module="services"><EmployeesPage /></ProtectedRoute>} />
            <Route path="infratuzilma"      element={<ProtectedRoute module="infrastructure"><InfratuzilmaPage /></ProtectedRoute>} />
            <Route path="atrof-muhit"       element={<ProtectedRoute module="monitoring"><AtrOfMuhitPage /></ProtectedRoute>} />
            <Route path="camera"            element={<ProtectedRoute module="alerts"><CameraPage /></ProtectedRoute>} />
            <Route path="mobile"            element={<ProtectedRoute module="infrastructure"><MobilePage /></ProtectedRoute>} />
            <Route path="my-district"        element={<ProtectedRoute module="services"><MyDistrictPage /></ProtectedRoute>} />
            <Route path="bilim-markazi"      element={<ProtectedRoute module="services"><BilimMarkaziPage /></ProtectedRoute>} />
            <Route path="murojaat"           element={<ProtectedRoute module="services"><MurojaatPage /></ProtectedRoute>} />
            <Route path="norozi-kayfiyat"    element={<ProtectedRoute module="services"><NoroziKayfiyatPage /></ProtectedRoute>} />
            <Route path="mfy-boshqaruv"      element={<ProtectedRoute roles={adminRoles}><MfyBoshqaruvPage /></ProtectedRoute>} />
            <Route path="yol-harakati"       element={<ProtectedRoute module="services"><YolHarakatiPage /></ProtectedRoute>} />
            <Route path="ai-assistant"        element={<ProtectedRoute module="services"><AiAssistantPage /></ProtectedRoute>} />
            <Route path="farovon-hayot"       element={<ProtectedRoute module="services"><FarovonHayotPage /></ProtectedRoute>} />
            <Route
              path="users"
              element={
                <ProtectedRoute roles={adminRoles}>
                  <UsersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="archive"
              element={
                <ProtectedRoute roles={adminRoles}>
                  <ArchivePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="nav-settings"
              element={
                <ProtectedRoute roles={adminRoles}>
                  <NavSettingsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="settings/wialon"
              element={
                <ProtectedRoute roles={adminRoles}>
                  <WialonSettingsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="settings/org-types"
              element={
                <ProtectedRoute roles={adminRoles}>
                  <OrgTypesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="settings/:section"
              element={
                <ProtectedRoute roles={adminRoles}>
                  <SettingsPlaceholderPage />
                </ProtectedRoute>
              }
            />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  )
}
