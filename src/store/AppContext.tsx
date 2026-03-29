import { createContext, useContext, useReducer, useEffect, type ReactNode } from 'react'
import Cookies from 'js-cookie'
import type { AppState, UserGoal, FitnessLevel } from '@/types'
import { generateWeeklyPlan } from '@/engine/workoutEngine'

const COOKIE_KEY = 'rungoal_data'
const COOKIE_EXPIRES = 90

interface StoredData {
  goal: UserGoal
  level: FitnessLevel
  currentWeek: number
}

type Action =
  | { type: 'SET_GOAL'; payload: UserGoal }
  | { type: 'SET_LEVEL'; payload: FitnessLevel }
  | { type: 'GENERATE_PLAN'; weekNumber?: number }
  | { type: 'NEXT_WEEK' }
  | { type: 'PREV_WEEK' }
  | { type: 'RESET' }
  | { type: 'RESTORE'; payload: StoredData }
  | { type: 'GO_TO_GOAL' }

export function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'SET_GOAL':
      return { ...state, goal: action.payload, step: 'level', weeklyPlan: null }

    case 'SET_LEVEL':
      return { ...state, level: action.payload }

    case 'GENERATE_PLAN': {
      if (!state.goal || !state.level) return state
      const week = action.weekNumber ?? state.currentWeek
      const plan = generateWeeklyPlan(state.goal, state.level, week)
      return { ...state, weeklyPlan: plan, currentWeek: week, step: 'plan' }
    }

    case 'NEXT_WEEK': {
      if (!state.goal || !state.level) return state
      const nextWeek = Math.min(state.currentWeek + 1, state.goal.weeksToGoal)
      const plan = generateWeeklyPlan(state.goal, state.level, nextWeek)
      return { ...state, weeklyPlan: plan, currentWeek: nextWeek }
    }

    case 'PREV_WEEK': {
      if (!state.goal || !state.level) return state
      const prevWeek = Math.max(state.currentWeek - 1, 1)
      const plan = generateWeeklyPlan(state.goal, state.level, prevWeek)
      return { ...state, weeklyPlan: plan, currentWeek: prevWeek }
    }

    case 'GO_TO_GOAL':
      return { ...state, step: 'goal' }

    case 'RESET':
      Cookies.remove(COOKIE_KEY)
      return { goal: null, level: null, weeklyPlan: null, currentWeek: 1, step: 'goal' }

    case 'RESTORE': {
      const { goal, level, currentWeek } = action.payload
      const plan = generateWeeklyPlan(goal, level, currentWeek)
      return { goal, level, weeklyPlan: plan, currentWeek, step: 'plan' }
    }

    default:
      return state
  }
}

const initialState: AppState = {
  goal: null,
  level: null,
  weeklyPlan: null,
  currentWeek: 1,
  step: 'goal',
}

interface AppContextValue {
  state: AppState
  setGoal: (goal: UserGoal) => void
  setLevel: (level: FitnessLevel) => void
  generatePlan: () => void
  nextWeek: () => void
  prevWeek: () => void
  reset: () => void
  goToGoal: () => void
}

const AppContext = createContext<AppContextValue | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState)

  // Restaurar do cookie na inicialização
  useEffect(() => {
    const stored = Cookies.get(COOKIE_KEY)
    if (stored) {
      try {
        const data = JSON.parse(stored) as StoredData
        if (data.goal && data.level) {
          dispatch({ type: 'RESTORE', payload: data })
        }
      } catch {
        Cookies.remove(COOKIE_KEY)
      }
    }
  }, [])

  // Persistir no cookie sempre que goal/level/semana mudar
  useEffect(() => {
    if (state.goal && state.level) {
      const data: StoredData = {
        goal: state.goal,
        level: state.level,
        currentWeek: state.currentWeek,
      }
      Cookies.set(COOKIE_KEY, JSON.stringify(data), { expires: COOKIE_EXPIRES })
    }
  }, [state.goal, state.level, state.currentWeek])

  const value: AppContextValue = {
    state,
    setGoal: (goal) => dispatch({ type: 'SET_GOAL', payload: goal }),
    setLevel: (level) => dispatch({ type: 'SET_LEVEL', payload: level }),
    generatePlan: () => dispatch({ type: 'GENERATE_PLAN' }),
    nextWeek: () => dispatch({ type: 'NEXT_WEEK' }),
    prevWeek: () => dispatch({ type: 'PREV_WEEK' }),
    reset: () => dispatch({ type: 'RESET' }),
    goToGoal: () => dispatch({ type: 'GO_TO_GOAL' }),
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used within AppProvider')
  return ctx
}
