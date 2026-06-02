import { Routes, Route } from 'react-router-dom'
import { Layout } from '@/components/Layout'
import { Dashboard } from '@/pages/Dashboard'
import { Splits } from '@/pages/Splits'
import { ActiveWorkout } from '@/pages/ActiveWorkout'
import { History } from '@/pages/History'
import { Progress } from '@/pages/Progress'
import { Settings } from '@/pages/Settings'
import { WorkoutSummary } from '@/pages/WorkoutSummary'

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
      {/* Aktivní trénink = fullscreen, bez spodní navigace */}
      <Route path="/workout/:splitId" element={<ActiveWorkout />} />
      <Route path="/workout-summary" element={<WorkoutSummary />} />
    </Routes>
  )
}
