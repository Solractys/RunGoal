import { X, Clock, MapPin, Zap } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { formatDistance, formatDuration } from '@/utils/pace'
import type { WorkoutSession } from '@/types'

interface WorkoutDetailProps {
  session: WorkoutSession
  onClose: () => void
}

const PHASE_ICON: Record<string, string> = {
  Aquecimento: '🔥',
  'Volta à calma': '🌊',
}

function getPhaseIcon(name: string): string {
  for (const key of Object.keys(PHASE_ICON)) {
    if (name.toLowerCase().includes(key.toLowerCase())) return PHASE_ICON[key]
  }
  return '⚡'
}

export function WorkoutDetail({ session, onClose }: WorkoutDetailProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />

      {/* Sheet */}
      <div className="relative w-full sm:max-w-lg bg-white border border-[#e2e4e8] rounded-t-2xl sm:rounded-2xl max-h-[90vh] overflow-y-auto shadow-xl">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-[#e2e4e8] px-5 py-4 flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Badge type={session.type} />
            </div>
            <h2 className="text-lg font-bold text-[#0a0a0a]">{session.name}</h2>
          </div>
          <button
            onClick={onClose}
            className="text-[#9ca3af] hover:text-[#0a0a0a] transition-colors p-1 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 py-5 space-y-5">
          {/* Stats */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-[#f8f9fa] border border-[#e2e4e8] rounded-xl p-3 text-center">
              <MapPin className="w-4 h-4 text-[#2563eb] mx-auto mb-1" />
              <div className="text-[#0a0a0a] font-bold text-sm">{formatDistance(session.totalDistanceKm)}</div>
              <div className="text-[#9ca3af] text-xs">Distância</div>
            </div>
            <div className="bg-[#f8f9fa] border border-[#e2e4e8] rounded-xl p-3 text-center">
              <Zap className="w-4 h-4 text-[#2563eb] mx-auto mb-1" />
              <div className="text-[#0a0a0a] font-bold text-sm">{session.paceLabel}</div>
              <div className="text-[#9ca3af] text-xs">Pace</div>
            </div>
            <div className="bg-[#f8f9fa] border border-[#e2e4e8] rounded-xl p-3 text-center">
              <Clock className="w-4 h-4 text-[#2563eb] mx-auto mb-1" />
              <div className="text-[#0a0a0a] font-bold text-sm">{formatDuration(session.estimatedDurationMinutes)}</div>
              <div className="text-[#9ca3af] text-xs">Duração</div>
            </div>
          </div>

          {/* Descrição */}
          <div>
            <h3 className="text-xs font-semibold text-[#9ca3af] uppercase tracking-wider mb-2">Visão Geral</h3>
            <p className="text-sm text-[#374151] leading-relaxed">{session.descriptionText}</p>
          </div>

          {/* Fases */}
          <div>
            <h3 className="text-xs font-semibold text-[#9ca3af] uppercase tracking-wider mb-3">Estrutura do Treino</h3>
            <div className="space-y-2">
              {session.phases.map((phase, idx) => (
                <div
                  key={idx}
                  className="bg-[#f8f9fa] border border-[#e2e4e8] rounded-xl p-4"
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-base">{getPhaseIcon(phase.name)}</span>
                      <span className="text-sm font-semibold text-[#0a0a0a]">{phase.name}</span>
                    </div>
                    <span className="text-xs font-mono text-[#2563eb] bg-[#2563eb]/8 px-2 py-0.5 rounded">
                      {phase.paceLabel}
                    </span>
                  </div>
                  <p className="text-xs text-[#6b7280] leading-relaxed">{phase.description}</p>
                  <div className="flex gap-4 mt-2">
                    {phase.distanceKm && (
                      <span className="text-xs text-[#9ca3af]">
                        📍 {formatDistance(phase.distanceKm)}
                      </span>
                    )}
                    {phase.durationMinutes && (
                      <span className="text-xs text-[#9ca3af]">
                        ⏱ ~{phase.durationMinutes} min
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="px-5 pb-5">
          <Button variant="secondary" className="w-full" onClick={onClose}>
            Fechar
          </Button>
        </div>
      </div>
    </div>
  )
}
