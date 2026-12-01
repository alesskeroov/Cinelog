import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './i18n'
import './index.css'
import { applyTheme, getInitialTheme } from './lib/theme'

applyTheme(getInitialTheme())   // render-dən əvvəl: ekran işıqlı "yanıb-sönmür"

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
