import { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import Layout from './components/Layout'
import ProtectedRoute from './components/ProtectedRoute'
import LoginPage from './pages/LoginPage'

// ── Sahifalar lazy-loading orqali yuklanadi ────────────────────────
// Sabab: barcha sahifalar avval bitta ~1.75MB JS faylga yig'ilib,
// har bir yuklanishda (hatto login sahifasida ham) to'liq yuklab
// olinar edi. Endi har bir sahifa faqat o'sha route ochilganda
// alohida chunk sifatida yuklanadi (React Router v7 + React.lazy).
const DashboardPage           = lazy(() => import('./pages/DashboardPage'))
const OrganizationsPage       = lazy(() => import('./pages/OrganizationsPage'))
const BuildingsPage           = lazy(() => import('./pages/BuildingsPage'))
const RoomsPage               = lazy(() => import('./pages/RoomsPage'))
const SensorsPage             = lazy(() => import('./pages/SensorsPage'))
const AlertsPage              = lazy(() => import('./pages/AlertsPage'))
const UsersPage               = lazy(() => import('./pages/UsersPage'))
const ArchivePage             = lazy(() => import('./pages/ArchivePage'))
const OrganizationDetailPage  = lazy(() => import('./pages/OrganizationDetailPage'))
const NavSettingsPage         = lazy(() => import('./pages/NavSettingsPage'))
const MapPage                 = lazy(() => import('./pages/MapPage'))
const ReportsPage             = lazy(() => import('./pages/ReportsPage'))
const SettingsPlaceholderPage = lazy(() => import('./pages/SettingsPlaceholderPage'))
const WialonSettingsPage      = lazy(() => import('./pages/WialonSettingsPage'))
const ModulesPage             = lazy(() => import('./pages/ModulesPage'))
const TozaHududPage           = lazy(() => import('./pages/TozaHududPage'))
const ObodonlashtirishPage    = lazy(() => import('./pages/ObodonlashtirishPage'))
const EmployeesPage           = lazy(() => import('./pages/EmployeesPage'))
const InfratuzilmaPage        = lazy(() => import('./pages/InfratuzilmaPage'))
const AtrOfMuhitPage          = lazy(() => import('./pages/AtrOfMuhitPage'))
const CameraPage              = lazy(() => import('./pages/CameraPage'))
const MobilePage              = lazy(() => import('./pages/MobilePage'))
const MyDistrictPage          = lazy(() => import('./pages/MyDistrictPage'))
const BilimMarkaziPage        = lazy(() => import('./pages/BilimMarkaziPage'))
const MurojaatPage            = lazy(() => import('./pages/MurojaatPage'))
const YolHarakatiPage         = lazy(() => import('./pages/YolHarakatiPage'))
const AiAssistantPage         = lazy(() => import('./pages/AiAssistantPage'))
const FarovonHayotPage        = lazy(() => import('./pages/FarovonHayotPage'))
const MfyBoshqaruvPage        = lazy(() => import('./pages/MfyBoshqaruvPage'))
const NoroziKayfiyatPage      = lazy(() => import('./pages/NoroziKayfiyatPage'))
const OrgTypesPage            = lazy(() => import('./pages/OrgTypesPage'))
const MaktablarDavomatPage    = lazy(() => import('./pages/MaktablarDavomatPage'))

const qc = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 10_000 } },
})

const adminRoles = ['developer', 'superadmin', 'admin']

function RouteLoading() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh' }}>
      <div style={{
        width: 36, height: 36, borderRadius: '50%',
        border: '3px solid rgba(100,116,139,0.25)', borderTopColor: '#2d6a9f',
        animation: 'sc-spin 0.8s linear infinite',
      }} />
      <style>{'@keyframes sc-spin { to { transform: rotate(360deg) } }'}</style>
    </div>
  )
}

export default function App() {
  return (
    <QueryClientProvider client={qc}>
      <BrowserRouter>
        <Suspense fallback={<RouteLoading />}>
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
            <Route path="maktablar-davomat"   element={<ProtectedRoute module="services"><MaktablarDavomatPage /></ProtectedRoute>} />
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
        </Suspense>
      </BrowserRouter>
    </QueryClientProvider>
  )
}
