import { useState } from 'react'
import { ChevronLeft, ChevronRight, Settings, Trash2, Target, MapPin, Zap, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { WorkoutCard } from '@/components/WorkoutCard'
import { WorkoutDetail } from '@/components/WorkoutDetail'
import { useApp } from '@/store/AppContext'
import { formatPace, formatDistance } from '@/utils/pace'
import type { WorkoutSession } from '@/types'

const LEVEL_LABEL: Record<string, string> = {
  beginner: 'Iniciante',
  intermediate: 'Intermediário',
  advanced: 'Avançado',
}

export function WeeklyPlanView() {
  const { state, nextWeek, prevWeek, reset, goToGoal } = useApp()
  const [selectedSession, setSelectedSession] = useState<WorkoutSession | null>(null)
  const [showConfirmReset, setShowConfirmReset] = useState(false)

  const { weeklyPlan, goal, level, currentWeek } = state

  if (!weeklyPlan || !goal || !level) return null

  const progress = Math.round((currentWeek / goal.weeksToGoal) * 100)

  function handleGoToSettings() {
    goToGoal()
  }

  const totalDistance = weeklyPlan.sessions.reduce((sum, s) => sum + s.totalDistanceKm, 0)

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-[#e2e4e8] px-4 py-3">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Target className="w-5 h-5 text-[#2563eb]" />
            <span className="font-bold text-[#0a0a0a] text-sm">
              Run<span className="text-[#2563eb]">Goal</span>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={handleGoToSettings}>
              <Settings className="w-4 h-4" />
              <span className="hidden sm:inline">Meta</span>
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setShowConfirmReset(true)}>
              <Trash2 className="w-4 h-4 text-red-400" />
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-2xl mx-auto w-full px-4 py-6">
        {/* Goal summary */}
        <div className="bg-white border border-[#e2e4e8] rounded-2xl p-4 mb-6">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-[#9ca3af] uppercase tracking-wider">Sua Meta</span>
            <span className="text-xs text-[#9ca3af]">{LEVEL_LABEL[level]}</span>
          </div>
          <div className="flex items-center gap-5 flex-wrap">
            <div className="flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[#2563eb]" />
              <span className="text-sm font-bold text-[#0a0a0a]">{formatDistance(goal.distanceKm)}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-[#2563eb]" />
              <span className="text-sm font-bold text-[#0a0a0a]">{formatPace(goal.targetPaceSeconds)} /km</span>
            </div>
            <div className="ml-auto text-right">
              <div className="text-xs text-[#9ca3af] mb-1">Semana {currentWeek} de {goal.weeksToGoal}</div>
              <div className="w-32 h-1.5 bg-[#e2e4e8] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#2563eb] rounded-full transition-all"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Week header */}
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-bold text-[#0a0a0a]">Semana {currentWeek}</h2>
            <p className="text-xs text-[#9ca3af]">
              {weeklyPlan.sessions.length} treinos · {formatDistance(totalDistance)} total
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={prevWeek}
              disabled={currentWeek <= 1}
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={nextWeek}
              disabled={currentWeek >= goal.weeksToGoal}
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Workout cards */}
        <div className="flex flex-col gap-3 mb-6">
          {weeklyPlan.sessions.map((session, idx) => (
            <WorkoutCard
              key={session.id}
              session={session}
              dayIndex={idx * Math.floor(7 / weeklyPlan.sessions.length)}
              onClick={() => setSelectedSession(session)}
            />
          ))}
        </div>

        {/* Next week button */}
        {currentWeek < goal.weeksToGoal && (
          <Button
            variant="secondary"
            size="lg"
            className="w-full"
            onClick={nextWeek}
          >
            <RefreshCw className="w-4 h-4" />
            Próxima Semana
          </Button>
        )}
        {currentWeek >= goal.weeksToGoal && (
          <div className="text-center py-6">
            <p className="text-2xl mb-2">🏆</p>
            <p className="text-[#0a0a0a] font-bold">Plano Completo!</p>
            <p className="text-[#6b7280] text-sm mt-1">Você chegou à semana final. Hora de correr!</p>
          </div>
        )}
      </main>

      {/* Workout Detail Modal */}
      {selectedSession && (
        <WorkoutDetail
          session={selectedSession}
          onClose={() => setSelectedSession(null)}
        />
      )}

      {/* Confirm Reset Modal */}
      {showConfirmReset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70" onClick={() => setShowConfirmReset(false)} />
          <div className="relative bg-white border border-[#e2e4e8] rounded-2xl p-6 max-w-sm w-full shadow-xl">
            <h3 className="text-[#0a0a0a] font-bold text-lg mb-2">Limpar dados?</h3>
            <p className="text-[#6b7280] text-sm mb-6">
              Todos os dados da sua meta e plano serão removidos. Você precisará configurar novamente.
            </p>
            <div className="flex gap-3">
              <Button variant="secondary" className="flex-1" onClick={() => setShowConfirmReset(false)}>
                Cancelar
              </Button>
              <Button variant="danger" className="flex-1" onClick={reset}>
                Limpar
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
