import { Clock, MapPin, ChevronRight } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { formatDistance, formatDuration } from '@/utils/pace'
import type { WorkoutSession } from '@/types'

const DAY_LABELS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']

const TYPE_ACCENT: Record<string, string> = {
  easy: 'border-l-blue-500',
  regenerative: 'border-l-sky-400',
  fartlek: 'border-l-indigo-500',
  intervals: 'border-l-indigo-400',
  strength: 'border-l-purple-500',
  long: 'border-l-green-500',
}

interface WorkoutCardProps {
  session: WorkoutSession
  dayIndex: number
  onClick: () => void
}

export function WorkoutCard({ session, dayIndex, onClick }: WorkoutCardProps) {
  const accent = TYPE_ACCENT[session.type] ?? 'border-l-gray-500'

  return (
    <button
      onClick={onClick}
      className={`w-full text-left bg-white border border-[#e2e4e8] border-l-2 ${accent} rounded-xl p-4 hover:bg-[#f8f9fa] hover:border-[#d1d5db] transition-all duration-150 active:scale-[0.98] cursor-pointer group`}
    >
      {/* Day label */}
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-semibold text-[#9ca3af] uppercase tracking-wider">
          {DAY_LABELS[dayIndex] ?? `Dia ${dayIndex + 1}`}
        </span>
        <ChevronRight className="w-4 h-4 text-[#d1d5db] group-hover:text-[#6b7280] transition-colors" />
      </div>

      {/* Badge + Name */}
      <div className="mb-3">
        <Badge type={session.type} className="mb-2" />
        <h3 className="text-sm font-bold text-[#0a0a0a] leading-tight">{session.name}</h3>
      </div>

      {/* Stats */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-1.5">
          <MapPin className="w-3.5 h-3.5 text-[#9ca3af]" />
          <span className="text-xs text-[#6b7280]">{formatDistance(session.totalDistanceKm)}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 text-[#9ca3af]" />
          <span className="text-xs text-[#6b7280]">{formatDuration(session.estimatedDurationMinutes)}</span>
        </div>
        <div className="ml-auto">
          <span className="text-xs font-mono text-[#2563eb]">{session.paceLabel}</span>
        </div>
      </div>
    </button>
  )
}
