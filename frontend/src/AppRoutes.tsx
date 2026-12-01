import { Navigate, Route, Routes } from 'react-router'
import { RequireAuth } from '@/auth/RequireAuth'
import { AppShell } from '@/components/AppShell'
import { DiscoverPage } from '@/pages/DiscoverPage'
import { LoginPage } from '@/pages/LoginPage'
import { MessagesPage } from '@/pages/MessagesPage'
import { OnboardingPage } from '@/pages/OnboardingPage'
import { MyProfileRedirect, ProfilePage } from '@/pages/ProfilePage'
import { RegisterPage } from '@/pages/RegisterPage'
import { SearchPage } from '@/pages/SearchPage'
import { TitlePage } from '@/pages/TitlePage'

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route element={<AppShell />}>
        <Route index element={<RequireAuth><DiscoverPage /></RequireAuth>} />
        <Route path="search" element={<SearchPage />} />
        <Route path="titles/:id" element={<TitlePage />} />
        <Route path="onboarding" element={<RequireAuth><OnboardingPage /></RequireAuth>} />
        <Route path="messages" element={<RequireAuth><MessagesPage /></RequireAuth>} />
        <Route path="messages/:id" element={<RequireAuth><MessagesPage /></RequireAuth>} />
        <Route path="profile" element={<RequireAuth><MyProfileRedirect /></RequireAuth>} />
        <Route path="u/:userName" element={<ProfilePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
