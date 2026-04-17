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
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route index element={<DashboardPage />} />
            <Route path="organizations" element={<OrganizationsPage />} />
            <Route path="organizations/:id" element={<OrganizationDetailPage />} />
            <Route path="buildings" element={<BuildingsPage />} />
            <Route path="rooms" element={<RoomsPage />} />
            <Route path="sensors" element={<SensorsPage />} />
            <Route path="alerts" element={<AlertsPage />} />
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
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  )
}
