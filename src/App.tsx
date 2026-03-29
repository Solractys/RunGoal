import { AppProvider, useApp } from '@/store/AppContext'
import { GoalSetup } from '@/pages/GoalSetup'
import { LevelSetup } from '@/pages/LevelSetup'
import { WeeklyPlanView } from '@/pages/WeeklyPlanView'

function AppContent() {
  const { state } = useApp()

  if (state.step === 'goal') return <GoalSetup />
  if (state.step === 'level') return <LevelSetup />
  return <WeeklyPlanView />
}

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  )
}
