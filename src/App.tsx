import { Routes, Route } from 'react-router-dom'
import { Layout } from '@/components/Layout'
import { Dashboard } from '@/pages/Dashboard'
import { Splits } from '@/pages/Splits'
import { History } from '@/pages/History'
import { Progress } from '@/pages/Progress'
import { Settings } from '@/pages/Settings'

/**
 * Kořenová komponenta = mapa obrazovek (rout).
 *
 * <Layout> je společný "rám" (spodní navigace) a jednotlivé stránky se
 * vykreslují dovnitř něj přes <Outlet/>.
 */
export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/splits" element={<Splits />} />
        <Route path="/history" element={<History />} />
        <Route path="/progress" element={<Progress />} />
        <Route path="/settings" element={<Settings />} />
      </Route>
    </Routes>
  )
}
