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
import IssiqlikNazoratPage from './pages/IssiqlikNazoratPage'
import TozaHududPage from './pages/TozaHududPage'
import ObodonlashtirishPage from './pages/ObodonlashtirishPage'
import InfratuzilmaPage from './pages/InfratuzilmaPage'
import AtrOfMuhitPage from './pages/AtrOfMuhitPage'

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
            <Route path="issiqlik-nazorati" element={<IssiqlikNazoratPage />} />
            <Route path="toza-hudud"        element={<TozaHududPage />} />
            <Route path="obodonlashtirish"  element={<ObodonlashtirishPage />} />
            <Route path="infratuzilma"      element={<InfratuzilmaPage />} />
            <Route path="atrof-muhit"       element={<AtrOfMuhitPage />} />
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
