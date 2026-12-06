import { Navigate, Route, Routes } from 'react-router'
import { AdminReportPage } from './AdminReportPage'
import { AdminReportsPage } from './AdminReportsPage'
import { AdminShell } from './AdminShell'
import { AdminUserPage } from './AdminUserPage'
import { AdminUsersPage } from './AdminUsersPage'

/** Lazy yüklənir (AppRoutes): admin kodu adi istifadəçinin əsas faylına düşmür. */
export default function AdminRoutes() {
  return (
    <Routes>
      <Route element={<AdminShell />}>
        <Route index element={<Navigate to="reports" replace />} />
        <Route path="reports" element={<AdminReportsPage />} />
        <Route path="reports/:id" element={<AdminReportPage />} />
        <Route path="users" element={<AdminUsersPage />} />
        <Route path="users/:userName" element={<AdminUserPage />} />
        <Route path="*" element={<Navigate to="reports" replace />} />
      </Route>
    </Routes>
  )
}
