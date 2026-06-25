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
            <Route path="map"            element={<MapPage />} />
            <Route path="organizations"  element={<OrganizationsPage />} />
            <Route path="organizations/:id" element={<OrganizationDetailPage />} />
            <Route path="buildings"      element={<BuildingsPage />} />
            <Route path="rooms"          element={<RoomsPage />} />
            <Route path="sensors"        element={<SensorsPage />} />
            <Route path="alerts"         element={<AlertsPage />} />
            <Route path="reports"        element={<ReportsPage />} />
            <Route path="issiqlik-nazorati" element={<Navigate to="/atrof-muhit?tab=issiqlik" replace />} />
            <Route path="toza-hudud"        element={<TozaHududPage />} />
            <Route path="obodonlashtirish"  element={<ObodonlashtirishPage />} />
            <Route path="employees"          element={<EmployeesPage />} />
            <Route path="infratuzilma"      element={<InfratuzilmaPage />} />
            <Route path="atrof-muhit"       element={<AtrOfMuhitPage />} />
            <Route path="camera"            element={<CameraPage />} />
            <Route path="mobile"            element={<MobilePage />} />
            <Route path="my-district"        element={<MyDistrictPage />} />
            <Route path="bilim-markazi"      element={<BilimMarkaziPage />} />
            <Route path="murojaat"           element={<MurojaatPage />} />
            <Route path="yol-harakati"       element={<YolHarakatiPage />} />
            <Route path="ai-assistant"        element={<AiAssistantPage />} />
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
