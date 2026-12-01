import { Navigate, Route, Routes } from 'react-router'
import { RequireAuth } from '@/auth/RequireAuth'
import { AppShell } from '@/components/AppShell'
import { ComingSoonPage } from '@/pages/ComingSoonPage'
import { DiscoverPage } from '@/pages/DiscoverPage'
import { LoginPage } from '@/pages/LoginPage'
import { ProfilePage } from '@/pages/ProfilePage'
import { RegisterPage } from '@/pages/RegisterPage'

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route element={<AppShell />}>
        <Route index element={<RequireAuth><DiscoverPage /></RequireAuth>} />
        <Route path="search" element={<ComingSoonPage titleKey="nav.search" />} />
        <Route path="onboarding" element={<RequireAuth><ComingSoonPage titleKey="discover.rateMore" /></RequireAuth>} />
        <Route path="messages" element={<RequireAuth><ComingSoonPage titleKey="nav.messages" /></RequireAuth>} />
        <Route path="profile" element={<RequireAuth><ProfilePage /></RequireAuth>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
