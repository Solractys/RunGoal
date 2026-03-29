import { useState } from 'react'
import { Target, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { useApp } from '@/store/AppContext'
import { parsePace, isValidPace } from '@/utils/pace'
import type { UserGoal } from '@/types'

const DISTANCE_OPTIONS = [
  { value: 5, label: '5 km' },
  { value: 10, label: '10 km' },
  { value: 21, label: '21 km (Meia Maratona)' },
  { value: 42, label: '42 km (Maratona)' },
]

const WEEKS_OPTIONS = [
  { value: 4, label: '4 semanas' },
  { value: 6, label: '6 semanas' },
  { value: 8, label: '8 semanas' },
  { value: 12, label: '12 semanas' },
  { value: 16, label: '16 semanas' },
  { value: 20, label: '20 semanas' },
]

interface FormErrors {
  pace?: string
}

export function GoalSetup() {
  const { state, setGoal } = useApp()

  const [distanceKm, setDistanceKm] = useState(state.goal?.distanceKm ?? 10)
  const [pace, setPace] = useState(
    state.goal ? formatPaceFromSeconds(state.goal.targetPaceSeconds) : '6:00',
  )
  const [weeksToGoal, setWeeksToGoal] = useState(state.goal?.weeksToGoal ?? 8)
  const [daysPerWeek, setDaysPerWeek] = useState<3 | 4 | 5>(state.goal?.daysPerWeek ?? 3)
  const [errors, setErrors] = useState<FormErrors>({})

  function formatPaceFromSeconds(seconds: number): string {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  function validate(): boolean {
    const newErrors: FormErrors = {}
    if (!isValidPace(pace)) {
      newErrors.pace = 'Pace inválido. Use o formato mm:ss (ex: 5:30). Intervalo: 3:00 a 12:00'
    }
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  function handleSubmit() {
    if (!validate()) return
    const goal: UserGoal = {
      distanceKm,
      targetPaceSeconds: parsePace(pace),
      weeksToGoal,
      daysPerWeek,
    }
    setGoal(goal)
  }

  function handlePaceChange(value: string) {
    // Permite apenas dígitos e ":"
    const clean = value.replace(/[^0-9:]/g, '')
    setPace(clean)
    if (errors.pace) setErrors({})
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-12">
      {/* Header */}
      <div className="text-center mb-10">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[#2563eb]/8 border border-[#2563eb]/15 mb-4">
          <Target className="w-7 h-7 text-[#2563eb]" />
        </div>
        <h1 className="text-3xl font-bold text-[#0a0a0a] mb-2">
          Run<span className="text-[#2563eb]">Goal</span>
        </h1>
        <p className="text-[#6b7280] text-sm">Seu gerador de treinos de corrida personalizado</p>
      </div>

      {/* Progress */}
      <div className="flex items-center gap-2 mb-8">
        <span className="text-xs font-medium text-[#2563eb]">Etapa 1</span>
        <div className="w-24 h-1 rounded bg-[#2563eb]" />
        <div className="w-24 h-1 rounded bg-[#e2e4e8]" />
        <span className="text-xs text-[#9ca3af]">Etapa 2</span>
      </div>

      {/* Card */}
      <div className="w-full max-w-md bg-white border border-[#e2e4e8] rounded-2xl p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-[#0a0a0a] mb-1">Defina sua meta</h2>
        <p className="text-sm text-[#6b7280] mb-6">Qual é o seu objetivo de corrida?</p>

        <div className="flex flex-col gap-5">
          <Select
            label="Distância alvo"
            value={distanceKm}
            onChange={(e) => setDistanceKm(Number(e.target.value))}
            options={DISTANCE_OPTIONS}
          />

          <Input
            label="Pace alvo"
            value={pace}
            onChange={(e) => handlePaceChange(e.target.value)}
            placeholder="ex: 5:30"
            hint="Formato: minutos:segundos por km (ex: 6:00)"
            error={errors.pace}
            maxLength={5}
          />

          <Select
            label="Prazo para atingir a meta"
            value={weeksToGoal}
            onChange={(e) => setWeeksToGoal(Number(e.target.value))}
            options={WEEKS_OPTIONS}
          />

          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-[#0a0a0a]">Dias disponíveis por semana</span>
            <div className="flex gap-3">
              {([3, 4, 5] as const).map((days) => (
                <button
                  key={days}
                  onClick={() => setDaysPerWeek(days)}
                  className={`flex-1 py-2.5 rounded-lg text-sm font-medium border transition-all cursor-pointer ${
                    daysPerWeek === days
                      ? 'bg-[#2563eb] border-[#2563eb] text-white'
                      : 'bg-white border-[#e2e4e8] text-[#6b7280] hover:border-[#9ca3af]'
                  }`}
                >
                  {days} dias
                </button>
              ))}
            </div>
          </div>
        </div>

        <Button onClick={handleSubmit} size="lg" className="w-full mt-8">
          Próximo
          <ChevronRight className="w-4 h-4" />
        </Button>
      </div>
    </div>
  )
}
