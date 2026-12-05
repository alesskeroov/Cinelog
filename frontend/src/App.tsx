import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter } from 'react-router'
import { ApiError } from './api/client'
import { AppRoutes } from './AppRoutes'
import { AuthProvider } from './auth/AuthProvider'
import i18n from './i18n'
import { RealtimeProvider } from './realtime/RealtimeProvider'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      refetchOnWindowFocus: false,
      // HTTP xətalarını (404, 429, 503...) təkrarlamırıq; yalnız şəbəkə xətasını bir dəfə
      retry: (count, error) => !(error instanceof ApiError) && count < 1,
    },
  },
})

// Dil dəyişəndə serverdən gələn məlumat (film adları, təsvirlər) yeni dildə yenidən yüklənsin
i18n.on('languageChanged', () => { void queryClient.invalidateQueries() })

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <RealtimeProvider>
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </RealtimeProvider>
      </AuthProvider>
    </QueryClientProvider>
  )
}
