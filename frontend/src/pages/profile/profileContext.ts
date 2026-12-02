import { useOutletContext } from 'react-router'
import type { ProfileDto } from '@/api/types'

/** Profil tabları başlığın yüklədiyi profil məlumatını buradan alır (Outlet context). */
export function useProfileContext() {
  return useOutletContext<ProfileDto>()
}
