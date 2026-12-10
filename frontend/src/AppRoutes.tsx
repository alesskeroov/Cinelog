import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import { RequireAdmin } from '@/admin/RequireAdmin'
import { RequireAuth } from '@/auth/RequireAuth'
import { AppShell } from '@/components/AppShell'
import { AuthShell } from '@/components/AuthLayout'
import { Toaster } from '@/components/Toaster'
import { useAuth } from '@/auth/useAuth'
import { DiscoverPage } from '@/pages/DiscoverPage'
import { FeedPage } from '@/pages/FeedPage'
import { ForgotPasswordPage } from '@/pages/ForgotPasswordPage'
import { LandingPage } from '@/pages/LandingPage'
import { ListEditorPage } from '@/pages/ListEditorPage'
import { ListPage } from '@/pages/ListPage'
import { ListsPage } from '@/pages/ListsPage'
import { LoginPage } from '@/pages/LoginPage'
import { MessagesPage } from '@/pages/MessagesPage'
import { NotificationsPage } from '@/pages/NotificationsPage'
import { OnboardingPage } from '@/pages/OnboardingPage'
import { MyProfileRedirect, ProfilePage } from '@/pages/ProfilePage'
import { ProfileActivity } from '@/pages/profile/ProfileActivity'
import { ProfileDiary } from '@/pages/profile/ProfileDiary'
import { ProfileFilms } from '@/pages/profile/ProfileFilms'
import { ProfileFollowList } from '@/pages/profile/ProfileFollowList'
import { ProfileLikes } from '@/pages/profile/ProfileLikes'
import { ProfileLists } from '@/pages/profile/ProfileLists'
import { ProfileOverview } from '@/pages/profile/ProfileOverview'
import { ProfileReviews } from '@/pages/profile/ProfileReviews'
// import { ProfileStats } from '@/pages/profile/ProfileStats' // statistika tabı müvəqqəti gizlədilib
import { ProfileWatchlist } from '@/pages/profile/ProfileWatchlist'
import { ReviewsPage } from '@/pages/ReviewsPage'
import { SettingsPage } from '@/pages/SettingsPage'
import { RegisterPage } from '@/pages/RegisterPage'
import { ResetPasswordPage } from '@/pages/ResetPasswordPage'
import { SearchPage } from '@/pages/SearchPage'
import { TitlePage } from '@/pages/TitlePage'
import { TonightPage } from '@/pages/TonightPage'
import { VerifyEmailPage } from '@/pages/VerifyEmailPage'
import { ConfirmEmailChangePage } from '@/pages/ConfirmEmailChangePage'

// Admin panel ayrıca faylda yüklənir: adi istifadəçinin əsas JS-i böyümür
const AdminRoutes = lazy(() => import('@/admin/AdminRoutes'))

export function AppRoutes() {
  return (
    <>
    <Toaster />
    <Routes>
      <Route element={<AuthShell />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />
        <Route path="/confirm-email-change" element={<ConfirmEmailChangePage />} />
      </Route>
      <Route index element={<HomeGate />} />
      <Route path="admin/*" element={
        <RequireAuth><RequireAdmin><Suspense fallback={null}><AdminRoutes /></Suspense></RequireAdmin></RequireAuth>
      } />
      <Route element={<AppShell />}>
        <Route path="discover" element={<RequireAuth><DiscoverPage /></RequireAuth>} />
        <Route path="search" element={<SearchPage />} />
        <Route path="titles/:id" element={<TitlePage />} />
        <Route path="reviews" element={<ReviewsPage />} />
        <Route path="lists" element={<ListsPage />} />
        <Route path="lists/new" element={<RequireAuth><ListEditorPage /></RequireAuth>} />
        <Route path="lists/:id" element={<ListPage />} />
        <Route path="lists/:id/edit" element={<RequireAuth><ListEditorPage /></RequireAuth>} />
        <Route path="onboarding" element={<RequireAuth><OnboardingPage /></RequireAuth>} />
        <Route path="messages" element={<RequireAuth><MessagesPage /></RequireAuth>} />
        <Route path="messages/:id" element={<RequireAuth><MessagesPage /></RequireAuth>} />
        <Route path="messages/new/:userName" element={<RequireAuth><MessagesPage /></RequireAuth>} />
        <Route path="notifications" element={<RequireAuth><NotificationsPage /></RequireAuth>} />
        <Route path="profile" element={<RequireAuth><MyProfileRedirect /></RequireAuth>} />
        <Route path="u/:userName" element={<ProfilePage />}>
          <Route index element={<ProfileOverview />} />
          <Route path="activity" element={<ProfileActivity />} />
          <Route path="films" element={<ProfileFilms />} />
          <Route path="diary" element={<ProfileDiary />} />
          <Route path="reviews" element={<ProfileReviews />} />
          <Route path="lists" element={<ProfileLists />} />
          <Route path="watchlist" element={<ProfileWatchlist />} />
          <Route path="likes" element={<ProfileLikes />} />
          {/* Statistika tabı müvəqqəti gizlədilib: */}
          {/* <Route path="stats" element={<ProfileStats />} /> */}
          <Route path="followers" element={<ProfileFollowList kind="followers" />} />
          <Route path="following" element={<ProfileFollowList kind="following" />} />
          <Route path="network" element={<Navigate to="../following" replace />} />
        </Route>
        <Route path="settings" element={<RequireAuth><SettingsPage /></RequireAuth>} />
        <Route path="tonight" element={<RequireAuth><TonightPage /></RequireAuth>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
    </>
  )
}

/** Ana səhifə: qonaq → tanıtım səhifəsi, daxil olmuş istifadəçi → lent (menyu ilə). */
function HomeGate() {
  const { status } = useAuth()
  return status === 'authenticated' ? <AppShell><FeedPage /></AppShell> : <LandingPage />
}
