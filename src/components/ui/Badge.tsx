import { clsx } from 'clsx'
import type { WorkoutType } from '@/types'

interface BadgeProps {
  type: WorkoutType
  className?: string
}

const TYPE_CONFIG: Record<WorkoutType, { label: string; className: string }> = {
  easy: { label: 'Leve', className: 'bg-blue-50 text-blue-600 border-blue-200' },
  regenerative: { label: 'Regenerativo', className: 'bg-sky-50 text-sky-600 border-sky-200' },
  fartlek: { label: 'Qualidade', className: 'bg-indigo-50 text-indigo-600 border-indigo-200' },
  intervals: { label: 'Intervalado', className: 'bg-indigo-50 text-indigo-600 border-indigo-200' },
  strength: { label: 'Força', className: 'bg-purple-50 text-purple-600 border-purple-200' },
  long: { label: 'Longo', className: 'bg-green-50 text-green-600 border-green-200' },
}

export function Badge({ type, className }: BadgeProps) {
  const config = TYPE_CONFIG[type]
  return (
    <span
      className={clsx(
        'inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border',
        config.className,
        className,
      )}
    >
      {config.label}
    </span>
  )
}
