import { useState } from 'react'
import { ChevronLeft, ChevronRight, Zap } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useApp } from '@/store/AppContext'
import type { FitnessLevel } from '@/types'

interface LevelOption {
  value: FitnessLevel
  label: string
  description: string
  proof: string
  time: string
  icon: string
}

const LEVELS: LevelOption[] = [
  {
    value: 'beginner',
    label: 'Iniciante',
    description: 'Nunca correu ou corre há menos de 6 meses, sem regularidade.',
    proof: 'Consegue correr até 2 km sem parar',
    time: '— ',
    icon: '🌱',
  },
  {
    value: 'intermediate',
    label: 'Intermediário',
    description: 'Corre com regularidade há pelo menos 6 meses, completa 5 km sem dificuldade.',
    proof: 'Consegue correr 5 km em até 40 minutos',
    time: '≤ 40 min',
    icon: '⚡',
  },
  {
    value: 'advanced',
    label: 'Avançado',
    description: 'Treina há mais de 1 ano com consistência, já completou provas organizadas.',
    proof: 'Consegue correr 10 km em menos de 60 minutos',
    time: '< 60 min',
    icon: '🔥',
  },
]

export function LevelSetup() {
  const { state, setLevel, generatePlan, goToGoal } = useApp()
  const [selected, setSelected] = useState<FitnessLevel | null>(state.level)

  function handleBack() {
    goToGoal()
  }

  function handleSubmit() {
    if (!selected) return
    setLevel(selected)
    generatePlan()
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-12">
      {/* Header */}
      <div className="text-center mb-10">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[#2563eb]/8 border border-[#2563eb]/15 mb-4">
          <Zap className="w-7 h-7 text-[#2563eb]" />
        </div>
        <h1 className="text-3xl font-bold text-[#0a0a0a] mb-2">
          Run<span className="text-[#2563eb]">Goal</span>
        </h1>
        <p className="text-[#6b7280] text-sm">Seu gerador de treinos de corrida personalizado</p>
      </div>

      {/* Progress */}
      <div className="flex items-center gap-2 mb-8">
        <span className="text-xs text-[#9ca3af]">Etapa 1</span>
        <div className="w-24 h-1 rounded bg-[#2563eb]" />
        <div className="w-24 h-1 rounded bg-[#2563eb]" />
        <span className="text-xs font-medium text-[#2563eb]">Etapa 2</span>
      </div>

      <div className="w-full max-w-lg">
        <div className="bg-white border border-[#e2e4e8] rounded-2xl p-6 shadow-sm mb-4">
          <h2 className="text-lg font-semibold text-[#0a0a0a] mb-1">Seu nível de condicionamento</h2>
          <p className="text-sm text-[#6b7280] mb-6">Escolha o nível que melhor descreve sua situação atual.</p>

          <div className="flex flex-col gap-3">
            {LEVELS.map((level) => (
              <button
                key={level.value}
                onClick={() => setSelected(level.value)}
                className={`w-full text-left p-4 rounded-xl border transition-all cursor-pointer ${
                  selected === level.value
                    ? 'bg-[#2563eb]/5 border-[#2563eb]/40'
                    : 'bg-white border-[#e2e4e8] hover:border-[#9ca3af]'
                }`}
              >
                <div className="flex items-start gap-3">
                  <span className="text-2xl mt-0.5">{level.icon}</span>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`font-semibold text-sm ${selected === level.value ? 'text-[#2563eb]' : 'text-[#0a0a0a]'}`}>
                        {level.label}
                      </span>
                      {selected === level.value && (
                        <span className="text-xs bg-[#2563eb]/10 text-[#2563eb] px-2 py-0.5 rounded-full">
                          Selecionado
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#6b7280] mb-2">{level.description}</p>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs text-[#9ca3af]">Prova de referência:</span>
                      <span className="text-xs text-[#374151]">{level.proof}</span>
                    </div>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="flex gap-3">
          <Button
            variant="secondary"
            size="lg"
            className="flex-1"
            onClick={handleBack}
          >
            <ChevronLeft className="w-4 h-4" />
            Voltar
          </Button>
          <Button
            size="lg"
            className="flex-1"
            disabled={!selected}
            onClick={handleSubmit}
          >
            Gerar Plano
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  )
}
