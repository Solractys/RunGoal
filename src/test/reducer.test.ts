import { describe, it, expect, vi, beforeEach } from 'vitest'
import { reducer } from '@/store/AppContext'
import type { AppState, UserGoal } from '@/types'

// Mock js-cookie para isolar o reducer de efeitos colaterais de cookie
vi.mock('js-cookie', () => ({
  default: {
    get: vi.fn(),
    set: vi.fn(),
    remove: vi.fn(),
  },
}))

// ─── Fixtures ─────────────────────────────────────────────────────────────────

const GOAL: UserGoal = {
  distanceKm: 10,
  targetPaceSeconds: 360,
  weeksToGoal: 8,
  daysPerWeek: 3,
}

const INITIAL: AppState = {
  goal: null,
  level: null,
  weeklyPlan: null,
  currentWeek: 1,
  step: 'goal',
}

const STATE_WITH_GOAL: AppState = {
  ...INITIAL,
  goal: GOAL,
  step: 'level',
}

const STATE_WITH_GOAL_AND_LEVEL: AppState = {
  ...STATE_WITH_GOAL,
  level: 'intermediate',
}

beforeEach(() => {
  vi.clearAllMocks()
})

// ─── SET_GOAL ─────────────────────────────────────────────────────────────────

describe('reducer — SET_GOAL', () => {
  it('salva a meta e avança para step "level"', () => {
    const next = reducer(INITIAL, { type: 'SET_GOAL', payload: GOAL })
    expect(next.goal).toEqual(GOAL)
    expect(next.step).toBe('level')
  })

  it('limpa weeklyPlan ao definir nova meta', () => {
    const stateWithPlan: AppState = {
      ...STATE_WITH_GOAL_AND_LEVEL,
      step: 'plan',
      weeklyPlan: { weekNumber: 1, totalWeeks: 8, sessions: [] },
    }
    const next = reducer(stateWithPlan, { type: 'SET_GOAL', payload: GOAL })
    expect(next.weeklyPlan).toBeNull()
  })

  it('não altera level e currentWeek ao mudar meta', () => {
    const stateWithLevel: AppState = { ...STATE_WITH_GOAL_AND_LEVEL }
    const next = reducer(stateWithLevel, { type: 'SET_GOAL', payload: { ...GOAL, distanceKm: 21 } })
    expect(next.level).toBe('intermediate')
    expect(next.currentWeek).toBe(1)
  })
})

// ─── SET_LEVEL ────────────────────────────────────────────────────────────────

describe('reducer — SET_LEVEL', () => {
  it('salva o nível mantendo os outros campos', () => {
    const next = reducer(STATE_WITH_GOAL, { type: 'SET_LEVEL', payload: 'beginner' })
    expect(next.level).toBe('beginner')
    expect(next.goal).toEqual(GOAL)
    expect(next.step).toBe('level')
  })

  it('substitui nível anterior', () => {
    const s = { ...STATE_WITH_GOAL_AND_LEVEL }
    const next = reducer(s, { type: 'SET_LEVEL', payload: 'advanced' })
    expect(next.level).toBe('advanced')
  })
})

// ─── GENERATE_PLAN ────────────────────────────────────────────────────────────

describe('reducer — GENERATE_PLAN', () => {
  it('gera plano e avança para step "plan"', () => {
    const next = reducer(STATE_WITH_GOAL_AND_LEVEL, { type: 'GENERATE_PLAN' })
    expect(next.step).toBe('plan')
    expect(next.weeklyPlan).not.toBeNull()
    expect(next.weeklyPlan?.sessions.length).toBeGreaterThan(0)
  })

  it('usa currentWeek do estado quando weekNumber não é fornecido', () => {
    const s: AppState = { ...STATE_WITH_GOAL_AND_LEVEL, currentWeek: 3 }
    const next = reducer(s, { type: 'GENERATE_PLAN' })
    expect(next.weeklyPlan?.weekNumber).toBe(3)
  })

  it('aceita weekNumber explícito sobrescrevendo o estado', () => {
    const next = reducer(STATE_WITH_GOAL_AND_LEVEL, { type: 'GENERATE_PLAN', weekNumber: 5 })
    expect(next.weeklyPlan?.weekNumber).toBe(5)
    expect(next.currentWeek).toBe(5)
  })

  it('não faz nada se goal estiver nulo', () => {
    const s: AppState = { ...INITIAL, level: 'intermediate' }
    const next = reducer(s, { type: 'GENERATE_PLAN' })
    expect(next).toBe(s) // mesma referência — sem mutação
  })

  it('não faz nada se level estiver nulo', () => {
    const s: AppState = { ...INITIAL, goal: GOAL }
    const next = reducer(s, { type: 'GENERATE_PLAN' })
    expect(next).toBe(s)
  })
})

// ─── NEXT_WEEK ────────────────────────────────────────────────────────────────

describe('reducer — NEXT_WEEK', () => {
  it('incrementa currentWeek em 1', () => {
    const s: AppState = { ...STATE_WITH_GOAL_AND_LEVEL, step: 'plan', currentWeek: 2, weeklyPlan: null }
    const next = reducer(s, { type: 'NEXT_WEEK' })
    expect(next.currentWeek).toBe(3)
  })

  it('não ultrapassa o total de semanas da meta', () => {
    const s: AppState = { ...STATE_WITH_GOAL_AND_LEVEL, step: 'plan', currentWeek: 8, weeklyPlan: null }
    const next = reducer(s, { type: 'NEXT_WEEK' })
    expect(next.currentWeek).toBe(8) // limite = weeksToGoal
  })

  it('re-gera o plano para a nova semana', () => {
    const s: AppState = { ...STATE_WITH_GOAL_AND_LEVEL, step: 'plan', currentWeek: 1, weeklyPlan: null }
    const next = reducer(s, { type: 'NEXT_WEEK' })
    expect(next.weeklyPlan?.weekNumber).toBe(2)
  })

  it('não faz nada sem goal', () => {
    const next = reducer(INITIAL, { type: 'NEXT_WEEK' })
    expect(next).toBe(INITIAL)
  })
})

// ─── PREV_WEEK ────────────────────────────────────────────────────────────────

describe('reducer — PREV_WEEK', () => {
  it('decrementa currentWeek em 1', () => {
    const s: AppState = { ...STATE_WITH_GOAL_AND_LEVEL, step: 'plan', currentWeek: 4, weeklyPlan: null }
    const next = reducer(s, { type: 'PREV_WEEK' })
    expect(next.currentWeek).toBe(3)
  })

  it('não vai abaixo da semana 1', () => {
    const s: AppState = { ...STATE_WITH_GOAL_AND_LEVEL, step: 'plan', currentWeek: 1, weeklyPlan: null }
    const next = reducer(s, { type: 'PREV_WEEK' })
    expect(next.currentWeek).toBe(1)
  })

  it('re-gera o plano para a semana anterior', () => {
    const s: AppState = { ...STATE_WITH_GOAL_AND_LEVEL, step: 'plan', currentWeek: 5, weeklyPlan: null }
    const next = reducer(s, { type: 'PREV_WEEK' })
    expect(next.weeklyPlan?.weekNumber).toBe(4)
  })
})

// ─── RESET ────────────────────────────────────────────────────────────────────

describe('reducer — RESET', () => {
  it('volta ao estado inicial', () => {
    const s: AppState = {
      goal: GOAL,
      level: 'advanced',
      weeklyPlan: { weekNumber: 3, totalWeeks: 8, sessions: [] },
      currentWeek: 3,
      step: 'plan',
    }
    const next = reducer(s, { type: 'RESET' })
    expect(next.goal).toBeNull()
    expect(next.level).toBeNull()
    expect(next.weeklyPlan).toBeNull()
    expect(next.currentWeek).toBe(1)
    expect(next.step).toBe('goal')
  })
})

// ─── RESTORE ──────────────────────────────────────────────────────────────────

describe('reducer — RESTORE', () => {
  it('restaura goal, level e semana e gera plano automaticamente', () => {
    const next = reducer(INITIAL, {
      type: 'RESTORE',
      payload: { goal: GOAL, level: 'intermediate', currentWeek: 3 },
    })
    expect(next.goal).toEqual(GOAL)
    expect(next.level).toBe('intermediate')
    expect(next.currentWeek).toBe(3)
    expect(next.step).toBe('plan')
    expect(next.weeklyPlan?.weekNumber).toBe(3)
    expect(next.weeklyPlan?.sessions.length).toBeGreaterThan(0)
  })
})
