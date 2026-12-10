import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { UpdatePrompt } from './components/UpdatePrompt'
import './i18n'
import './index.css'
import './lib/installPrompt'   // "Quraşdır" təklifini erkən tutmaq üçün
import { applyTheme, getInitialTheme } from './lib/theme'

applyTheme(getInitialTheme())   // render-dən əvvəl: ekran işıqlı "yanıb-sönmür"

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
    {/* App-dan kənarda: testlərdə (App/AppRoutes) PWA virtual modulu yüklənmir */}
    <UpdatePrompt />
  </StrictMode>,
)
