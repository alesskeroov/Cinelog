import type { AdminReportRow } from '@/api/admin'

// Admin panel yalnız azərbaycancadır (tərcümə olunmur)
export const REASON_LABELS: Record<AdminReportRow['reason'], string> = {
  Spam: 'Spam',
  Harassment: 'Təhqir / təqib',
  FakeProfile: 'Saxta profil',
  Other: 'Digər',
}

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleString('az', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
