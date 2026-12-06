import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiFetch, type ApiError } from './client'
import type { components } from './schema'

type S = components['schemas']
export type AdminReportRow = S['AdminReportRowDto']
export type AdminReportList = S['AdminReportListDto']
export type AdminReportDetail = S['AdminReportDetailDto']
export type AdminUserRow = S['AdminUserRowDto']
export type AdminUserDetail = S['AdminUserDetailDto']
export type ReportStatus = S['ReportStatus']
/** 1, 7, 30 gün və ya null (daimi). */
export type BanDays = 1 | 7 | 30 | null

export const ADMIN_PAGE_SIZE = 20

export function useAdminReports(status: ReportStatus, page: number) {
  return useQuery<AdminReportList, ApiError>({
    queryKey: ['admin', 'reports', status, page],
    queryFn: () => apiFetch(`/api/admin/reports?status=${status}&page=${page}`),
    placeholderData: keepPreviousData,
  })
}

export function useAdminReport(id: string) {
  return useQuery<AdminReportDetail, ApiError>({
    queryKey: ['admin', 'report', id],
    queryFn: () => apiFetch(`/api/admin/reports/${id}`),
  })
}

export function useAdminUsers(q: string) {
  return useQuery<AdminUserRow[], ApiError>({
    queryKey: ['admin', 'users', q],
    queryFn: () => apiFetch(`/api/admin/users?q=${encodeURIComponent(q)}`),
    placeholderData: keepPreviousData,
  })
}

export function useAdminUser(userName: string) {
  return useQuery<AdminUserDetail, ApiError>({
    queryKey: ['admin', 'user', userName],
    queryFn: () => apiFetch(`/api/admin/users/${encodeURIComponent(userName)}`),
  })
}

/** Admin mutasiyalarından sonra bütün admin sorğuları yenilənir (sayğac, siyahılar, detallar). */
function useAdminMutation<TVars>(mutationFn: (vars: TVars) => Promise<void>) {
  const client = useQueryClient()
  return useMutation<void, ApiError, TVars>({
    mutationFn,
    onSuccess: () => client.invalidateQueries({ queryKey: ['admin'] }),
  })
}

export const useCloseReport = () =>
  useAdminMutation(({ id, note }: { id: string; note: string | null }) =>
    apiFetch(`/api/admin/reports/${id}/close`, { method: 'POST', json: { note } }))

export const useBanUser = () =>
  useAdminMutation(({ userName, days, reason }: { userName: string; days: BanDays; reason: string }) =>
    apiFetch(`/api/admin/users/${encodeURIComponent(userName)}/ban`, { method: 'POST', json: { days, reason } }))

export const useUnbanUser = () =>
  useAdminMutation((userName: string) =>
    apiFetch(`/api/admin/users/${encodeURIComponent(userName)}/unban`, { method: 'POST' }))
