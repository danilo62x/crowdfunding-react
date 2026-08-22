import { useEffect, lazy, Suspense, type ReactNode } from 'react'
import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import PublicLayout from '@/components/layout/PublicLayout'
import AppLayout from '@/components/layout/AppLayout'
import { useUiStore } from '@/stores/ui'
import { useAuthStore } from '@/stores/auth'

// Site público
const HomePage = lazy(() => import('@/pages/public/HomePage'))
const DiscoverPage = lazy(() => import('@/pages/public/DiscoverPage'))
const CampaignPage = lazy(() => import('@/pages/public/CampaignPage'))
const BackPage = lazy(() => import('@/pages/public/BackPage'))
const CategoryPage = lazy(() => import('@/pages/public/CategoryPage'))
const HowItWorksPage = lazy(() => import('@/pages/public/HowItWorksPage'))

// Autenticação (layout em branco)
const LoginPage = lazy(() => import('@/pages/public/LoginPage'))
const RegisterPage = lazy(() => import('@/pages/public/RegisterPage'))

// Área do criador
const DashboardPage = lazy(() => import('@/pages/app/DashboardPage'))
const CampaignsPage = lazy(() => import('@/pages/app/CampaignsPage'))
const CampaignEditorPage = lazy(() => import('@/pages/app/CampaignEditorPage'))
const BackersPage = lazy(() => import('@/pages/app/BackersPage'))
const UpdatesPage = lazy(() => import('@/pages/app/UpdatesPage'))
const AccountabilityPage = lazy(() => import('@/pages/app/AccountabilityPage'))
const SettingsPage = lazy(() => import('@/pages/app/SettingsPage'))
const NotFoundPage = lazy(() => import('@/pages/app/NotFoundPage'))

function RequireAuth({ children }: { children: ReactNode }) {
  const isAuth = useAuthStore((s) => s.isAuthenticated())
  const location = useLocation()
  if (!isAuth) {
    return <Navigate to={`/login?redirect=${encodeURIComponent(location.pathname)}`} replace />
  }
  return <>{children}</>
}

function PageLoader() {
  return (
    <div
      className="flex h-screen w-full items-center justify-center"
      style={{ backgroundColor: 'var(--tx-body-bg)' }}
    >
      <span className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
    </div>
  )
}

export default function App() {
  const applyTheme = useUiStore((s) => s.applyTheme)

  useEffect(() => {
    applyTheme()
    document.title = 'Vaquinha — Financiamento coletivo'
  }, [applyTheme])

  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        {/* Site público */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/campanhas" element={<DiscoverPage />} />
          <Route path="/campanha/:slug" element={<CampaignPage />} />
          <Route path="/campanha/:slug/apoiar" element={<BackPage />} />
          <Route path="/categoria/:slug" element={<CategoryPage />} />
          <Route path="/como-funciona" element={<HowItWorksPage />} />
        </Route>

        {/* Autenticação */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/registro" element={<RegisterPage />} />

        {/* Área do criador */}
        <Route
          path="/app"
          element={
            <RequireAuth>
              <AppLayout />
            </RequireAuth>
          }
        >
          <Route index element={<DashboardPage />} />
          <Route path="campanhas" element={<CampaignsPage />} />
          <Route path="campanhas/:id" element={<CampaignEditorPage />} />
          <Route path="apoiadores" element={<BackersPage />} />
          <Route path="novidades" element={<UpdatesPage />} />
          <Route path="prestacao" element={<AccountabilityPage />} />
          <Route path="configuracoes" element={<SettingsPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  )
}
