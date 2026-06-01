import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { AppStateProvider } from '@/state/AppStateContext'
import { App } from '@/App'
import '@/index.css'

// Vstupní bod aplikace. Tady "namountujeme" React do <div id="root"> v index.html.
//
// Pořadí obalů (providerů):
//   BrowserRouter   → umožní navigaci mezi obrazovkami (URL adresy)
//   AppStateProvider → zpřístupní globální stav (data + akce) celé appce
//   App              → naše aplikace (routy a obrazovky)
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <AppStateProvider>
        <App />
      </AppStateProvider>
    </BrowserRouter>
  </StrictMode>,
)
