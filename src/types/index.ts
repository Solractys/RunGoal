export type FitnessLevel = 'beginner' | 'intermediate' | 'advanced'

export type WorkoutType = 'easy' | 'fartlek' | 'intervals' | 'strength' | 'long' | 'regenerative'

export interface UserGoal {
  distanceKm: number
  targetPaceSeconds: number // pace alvo em segundos por km
  weeksToGoal: number
  daysPerWeek: 3 | 4 | 5
}

export interface WorkoutPhase {
  name: string
  description: string
  paceSeconds: number // pace em segundos por km
  paceLabel: string // ex: "5:30 /km"
  durationMinutes?: number
  distanceKm?: number
}

export interface WorkoutSession {
  id: string
  name: string
  type: WorkoutType
  totalDistanceKm: number
  mainPaceSeconds: number
  paceLabel: string
  phases: WorkoutPhase[]
  descriptionText: string
  estimatedDurationMinutes: number
}

export interface WeeklyPlan {
  weekNumber: number
  totalWeeks: number
  sessions: WorkoutSession[]
}

export interface AppState {
  goal: UserGoal | null
  level: FitnessLevel | null
  weeklyPlan: WeeklyPlan | null
  currentWeek: number
  step: 'goal' | 'level' | 'plan'
}
