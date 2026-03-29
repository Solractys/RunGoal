import { describe, it, expect } from 'vitest'
import { buildVolumeSchedule, getLongRunDistance, generateWeeklyPlan } from '@/engine/workoutEngine'
import type { UserGoal, FitnessLevel, WorkoutType } from '@/types'

// ─── Fixtures ─────────────────────────────────────────────────────────────────

const BASE_GOAL: UserGoal = {
  distanceKm: 10,
  targetPaceSeconds: 360, // 6:00 /km
  weeksToGoal: 8,
  daysPerWeek: 3,
}

function goal(overrides: Partial<UserGoal> = {}): UserGoal {
  return { ...BASE_GOAL, ...overrides }
}

// ─── buildVolumeSchedule ──────────────────────────────────────────────────────

describe('buildVolumeSchedule — tamanho e tipos de semana', () => {
  it('retorna exatamente totalWeeks entradas', () => {
    for (const weeks of [4, 6, 8, 12, 16, 20]) {
      expect(buildVolumeSchedule('intermediate', weeks)).toHaveLength(weeks)
    }
  })

  it('semana 1 começa na base do nível (beginner ≈ 12, intermediate ≈ 26, advanced ≈ 44)', () => {
    expect(buildVolumeSchedule('beginner', 8)[0]).toBeCloseTo(12, 0)
    expect(buildVolumeSchedule('intermediate', 8)[0]).toBeCloseTo(26, 0)
    expect(buildVolumeSchedule('advanced', 8)[0]).toBeCloseTo(44, 0)
  })

  it('último item (semana de prova) é 50% do pico de build anterior', () => {
    const schedule = buildVolumeSchedule('intermediate', 8)
    // Pico = maior valor nas semanas de build (semanas 1-6, excluindo taper)
    const buildPeak = Math.max(...schedule.slice(0, 6))
    expect(schedule[7]).toBeCloseTo(buildPeak * 0.50, 0)
  })

  it('penúltimo item (taper) é 70% do pico de build anterior', () => {
    const schedule = buildVolumeSchedule('intermediate', 8)
    const buildPeak = Math.max(...schedule.slice(0, 6))
    expect(schedule[6]).toBeCloseTo(buildPeak * 0.70, 0)
  })

  it('volume da semana de prova < taper < pico de build', () => {
    const schedule = buildVolumeSchedule('intermediate', 12)
    const n = schedule.length
    expect(schedule[n - 1]).toBeLessThan(schedule[n - 2]) // prova < taper
    expect(schedule[n - 2]).toBeLessThan(Math.max(...schedule.slice(0, n - 2))) // taper < pico
  })
})

describe('buildVolumeSchedule — deload', () => {
  it('planos ≥ 7 semanas têm deload na 4ª semana', () => {
    const schedule = buildVolumeSchedule('intermediate', 8)
    // Semana 4 (índice 3) deve ser menor que semana 3 (índice 2)
    expect(schedule[3]).toBeLessThan(schedule[2])
    expect(schedule[3]).toBeCloseTo(schedule[2] * 0.85, 0)
  })

  it('planos < 7 semanas NÃO têm deload', () => {
    // Plano de 6 semanas: sem deload, só build + taper + prova
    const schedule = buildVolumeSchedule('intermediate', 6)
    // Semanas 1-4 (build) devem ser crescentes
    expect(schedule[1]).toBeGreaterThan(schedule[0])
    expect(schedule[2]).toBeGreaterThan(schedule[1])
    expect(schedule[3]).toBeGreaterThan(schedule[2]) // sem deload
  })

  it('deload a cada 4 semanas em planos longos (12 semanas)', () => {
    const schedule = buildVolumeSchedule('intermediate', 12)
    // Semana 4 (idx 3) e semana 8 (idx 7) devem ser deloads
    expect(schedule[3]).toBeLessThan(schedule[2]) // deload semana 4
    expect(schedule[7]).toBeLessThan(schedule[6]) // deload semana 8
  })
})

describe('buildVolumeSchedule — progressão', () => {
  it('semanas de build são crescentes', () => {
    const schedule = buildVolumeSchedule('intermediate', 8)
    // Semanas 1, 2, 3 são build; 5, 6 são build
    expect(schedule[1]).toBeGreaterThan(schedule[0])
    expect(schedule[2]).toBeGreaterThan(schedule[1])
    expect(schedule[5]).toBeGreaterThan(schedule[4])
  })

  it('volume não ultrapassa o pico do nível (beginner ≤ 22, intermediate ≤ 48, advanced ≤ 72)', () => {
    for (const [level, peak] of [['beginner', 22], ['intermediate', 48], ['advanced', 72]] as const) {
      const schedule = buildVolumeSchedule(level, 20)
      expect(Math.max(...schedule)).toBeLessThanOrEqual(peak)
    }
  })

  it('advanced > intermediate > beginner em qualquer semana de build', () => {
    const adv = buildVolumeSchedule('advanced', 8)
    const int = buildVolumeSchedule('intermediate', 8)
    const beg = buildVolumeSchedule('beginner', 8)
    // Semana 1 (build pura)
    expect(adv[0]).toBeGreaterThan(int[0])
    expect(int[0]).toBeGreaterThan(beg[0])
  })

  it('aumento semanal não excede 10% em semanas de build consecutivas', () => {
    for (const level of ['beginner', 'intermediate', 'advanced'] as FitnessLevel[]) {
      const schedule = buildVolumeSchedule(level, 12)
      for (let i = 1; i < 10; i++) {
        // schedule[i-1] = semana i (número), schedule[i] = semana i+1
        // Ciclo de semana i: (i - 1) % 4; de semana i+1: i % 4
        const prevIsDeload = (i - 1) % 4 === 3
        const currIsDeload = i % 4 === 3
        const isTaper = i >= schedule.length - 2
        // Só verifica pares em que NENHUMA das duas semanas é deload ou taper
        if (prevIsDeload || currIsDeload || isTaper) continue
        const increase = (schedule[i] - schedule[i - 1]) / schedule[i - 1]
        expect(increase).toBeLessThanOrEqual(0.11) // 11% de tolerância por arredondamento
      }
    }
  })
})

// ─── getLongRunDistance ───────────────────────────────────────────────────────

describe('getLongRunDistance — taper', () => {
  it('semana de prova = 50% da meta', () => {
    const result = getLongRunDistance(goal(), 'intermediate', 8, 20)
    expect(result).toBeCloseTo(BASE_GOAL.distanceKm * 0.50, 1)
  })

  it('semana pré-prova = 70% da meta', () => {
    const result = getLongRunDistance(goal(), 'intermediate', 7, 25)
    expect(result).toBeCloseTo(BASE_GOAL.distanceKm * 0.70, 1)
  })
})

describe('getLongRunDistance — progressão', () => {
  it('semana 1 começa abaixo do valor de pico (85% da meta)', () => {
    const peak = BASE_GOAL.distanceKm * 0.85
    const week1 = getLongRunDistance(goal(), 'intermediate', 1, 26)
    expect(week1).toBeLessThan(peak)
  })

  it('última semana de build (semana 6 de 8) chega perto de 85% da meta', () => {
    const schedule = buildVolumeSchedule('intermediate', 8)
    const week6 = getLongRunDistance(goal(), 'intermediate', 6, schedule[5])
    const peak = BASE_GOAL.distanceKm * 0.85
    // Deve estar entre 75% e 90% da meta
    expect(week6).toBeGreaterThan(BASE_GOAL.distanceKm * 0.75)
    expect(week6).toBeLessThanOrEqual(peak + 0.1)
  })

  it('semana 1 → semana 3: distância do longão cresce', () => {
    const schedule = buildVolumeSchedule('intermediate', 8)
    const w1 = getLongRunDistance(goal(), 'intermediate', 1, schedule[0])
    const w2 = getLongRunDistance(goal(), 'intermediate', 2, schedule[1])
    const w3 = getLongRunDistance(goal(), 'intermediate', 3, schedule[2])
    expect(w2).toBeGreaterThan(w1)
    expect(w3).toBeGreaterThan(w2)
  })

  it('semana 4 (deload): longão menor que semana 3', () => {
    const schedule = buildVolumeSchedule('intermediate', 8)
    const w3 = getLongRunDistance(goal(), 'intermediate', 3, schedule[2])
    const w4 = getLongRunDistance(goal(), 'intermediate', 4, schedule[3])
    expect(w4).toBeLessThan(w3)
  })
})

describe('getLongRunDistance — caps', () => {
  it('nunca excede a distância da meta', () => {
    const schedule = buildVolumeSchedule('advanced', 8)
    for (let w = 1; w <= 8; w++) {
      const dist = getLongRunDistance(goal(), 'advanced', w, schedule[w - 1])
      expect(dist).toBeLessThanOrEqual(BASE_GOAL.distanceKm)
    }
  })

  it('nunca ultrapassa 30% do volume semanal', () => {
    const schedule = buildVolumeSchedule('intermediate', 8)
    for (let w = 1; w <= 6; w++) { // exclui taper
      const weekly = schedule[w - 1]
      const dist = getLongRunDistance(goal(), 'intermediate', w, weekly)
      expect(dist).toBeLessThanOrEqual(weekly * 0.30 + 0.1) // +0.1 tolerância de arredondamento
    }
  })

  it('sempre retorna pelo menos 2 km', () => {
    // Mesmo com volume semanal muito baixo
    const dist = getLongRunDistance(goal({ distanceKm: 5 }), 'beginner', 1, 5)
    expect(dist).toBeGreaterThanOrEqual(2.0)
  })

  it('maratona (42 km): longão nunca excede 42 km', () => {
    const marathonGoal = goal({ distanceKm: 42, weeksToGoal: 16 })
    const schedule = buildVolumeSchedule('advanced', 16)
    for (let w = 1; w <= 16; w++) {
      const dist = getLongRunDistance(marathonGoal, 'advanced', w, schedule[w - 1])
      expect(dist).toBeLessThanOrEqual(42)
    }
  })

  it('iniciante 5 km: longão semana 1 ≥ longRunMin (2.5 km)', () => {
    const schedule = buildVolumeSchedule('beginner', 8)
    const dist = getLongRunDistance(goal({ distanceKm: 5 }), 'beginner', 1, schedule[0])
    expect(dist).toBeGreaterThanOrEqual(2.5)
  })
})

// ─── generateWeeklyPlan — estrutura ──────────────────────────────────────────

describe('generateWeeklyPlan — estrutura básica', () => {
  it('retorna weekNumber e totalWeeks corretos', () => {
    const plan = generateWeeklyPlan(goal(), 'intermediate', 3)
    expect(plan.weekNumber).toBe(3)
    expect(plan.totalWeeks).toBe(8)
  })

  it('gera 3 sessões para 3 dias/semana', () => {
    expect(generateWeeklyPlan(goal({ daysPerWeek: 3 }), 'intermediate').sessions).toHaveLength(3)
  })

  it('gera 4 sessões para 4 dias/semana', () => {
    expect(generateWeeklyPlan(goal({ daysPerWeek: 4 }), 'intermediate').sessions).toHaveLength(4)
  })

  it('gera 5 sessões para 5 dias/semana', () => {
    expect(generateWeeklyPlan(goal({ daysPerWeek: 5 }), 'intermediate').sessions).toHaveLength(5)
  })

  it('cada sessão tem todos os campos obrigatórios', () => {
    const plan = generateWeeklyPlan(goal({ daysPerWeek: 5 }), 'beginner')
    for (const session of plan.sessions) {
      expect(session.id).toBeTruthy()
      expect(session.name).toBeTruthy()
      expect(session.type).toBeTruthy()
      expect(session.totalDistanceKm).toBeGreaterThan(0)
      expect(session.mainPaceSeconds).toBeGreaterThan(0)
      expect(session.paceLabel).toMatch(/\d+:\d{2}/)
      expect(session.phases.length).toBeGreaterThan(0)
      expect(session.descriptionText).toBeTruthy()
      expect(session.estimatedDurationMinutes).toBeGreaterThan(0)
    }
  })

  it('IDs são únicos dentro da mesma semana', () => {
    const plan = generateWeeklyPlan(goal({ daysPerWeek: 5 }), 'advanced')
    const ids = plan.sessions.map((s) => s.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('IDs incluem o número da semana', () => {
    const plan = generateWeeklyPlan(goal(), 'intermediate', 5)
    for (const session of plan.sessions) expect(session.id).toContain('w5')
  })
})

describe('generateWeeklyPlan — sequência de tipos', () => {
  it('3 dias: easy → fartlek → long', () => {
    const types = generateWeeklyPlan(goal({ daysPerWeek: 3 }), 'intermediate').sessions.map((s) => s.type) as WorkoutType[]
    expect(types).toEqual(['easy', 'fartlek', 'long'])
  })

  it('4 dias: easy → fartlek → strength → long', () => {
    const types = generateWeeklyPlan(goal({ daysPerWeek: 4 }), 'intermediate').sessions.map((s) => s.type) as WorkoutType[]
    expect(types).toEqual(['easy', 'fartlek', 'strength', 'long'])
  })

  it('5 dias: easy → fartlek → strength → regenerative → long', () => {
    const types = generateWeeklyPlan(goal({ daysPerWeek: 5 }), 'intermediate').sessions.map((s) => s.type) as WorkoutType[]
    expect(types).toEqual(['easy', 'fartlek', 'strength', 'regenerative', 'long'])
  })
})

// ─── generateWeeklyPlan — paces ───────────────────────────────────────────────

describe('generateWeeklyPlan — paces por nível', () => {
  const targetPace = 360 // 6:00 /km
  const levels: FitnessLevel[] = ['beginner', 'intermediate', 'advanced']

  it.each(levels)('sessão fácil (%s): pace mais lento que o alvo', (level) => {
    const easy = generateWeeklyPlan(goal(), level).sessions.find((s) => s.type === 'easy')!
    expect(easy.mainPaceSeconds).toBeGreaterThan(targetPace)
  })

  it.each(levels)('fartlek (%s): pace rápido mais rápido que o alvo', (level) => {
    const fartlek = generateWeeklyPlan(goal(), level).sessions.find((s) => s.type === 'fartlek')!
    expect(fartlek.mainPaceSeconds).toBeLessThan(targetPace)
  })

  it.each(levels)('corrida longa (%s): pace mais lento que o alvo', (level) => {
    const longRun = generateWeeklyPlan(goal(), level).sessions.find((s) => s.type === 'long')!
    expect(longRun.mainPaceSeconds).toBeGreaterThan(targetPace)
  })

  it('pace do longão: avançado < intermediário < iniciante', () => {
    const getLong = (level: FitnessLevel) =>
      generateWeeklyPlan(goal({ daysPerWeek: 3 }), level).sessions.find((s) => s.type === 'long')!.mainPaceSeconds
    expect(getLong('advanced')).toBeLessThan(getLong('intermediate'))
    expect(getLong('intermediate')).toBeLessThan(getLong('beginner'))
  })
})

// ─── generateWeeklyPlan — volume por nível ───────────────────────────────────

describe('generateWeeklyPlan — volume por nível', () => {
  it('advanced > intermediate > beginner na semana 1', () => {
    const totalDist = (level: FitnessLevel) =>
      generateWeeklyPlan(goal({ daysPerWeek: 3 }), level, 1).sessions.reduce((s, x) => s + x.totalDistanceKm, 0)

    expect(totalDist('advanced')).toBeGreaterThan(totalDist('intermediate'))
    expect(totalDist('intermediate')).toBeGreaterThan(totalDist('beginner'))
  })

  it('volume semanal é positivo e razoável (> 5 km) para todas as combinações', () => {
    for (const level of ['beginner', 'intermediate', 'advanced'] as FitnessLevel[]) {
      for (const days of [3, 4, 5] as const) {
        const total = generateWeeklyPlan(goal({ daysPerWeek: days }), level, 1)
          .sessions.reduce((s, x) => s + x.totalDistanceKm, 0)
        expect(total).toBeGreaterThan(5)
      }
    }
  })

  it('volume iniciante semana 1 está dentro da faixa esperada (8–16 km)', () => {
    const total = generateWeeklyPlan(goal({ daysPerWeek: 3 }), 'beginner', 1)
      .sessions.reduce((s, x) => s + x.totalDistanceKm, 0)
    expect(total).toBeGreaterThanOrEqual(8)
    expect(total).toBeLessThanOrEqual(16)
  })

  it('volume intermediário semana 1 (3 dias) está dentro da faixa esperada (15–28 km)', () => {
    // 3 dias: easy(28%) + fartlek(22%) + longão(≈50% da meta)
    // base=26km → easy≈7.3 + fartlek≈5.7 + long≈5.0 = ~18 km
    const total = generateWeeklyPlan(goal({ daysPerWeek: 3 }), 'intermediate', 1)
      .sessions.reduce((s, x) => s + x.totalDistanceKm, 0)
    expect(total).toBeGreaterThanOrEqual(15)
    expect(total).toBeLessThanOrEqual(28)
  })
})

// ─── generateWeeklyPlan — progressão e taper ─────────────────────────────────

describe('generateWeeklyPlan — progressão e estrutura do plano', () => {
  it('semanas 1 → 2 → 3: volume crescente para intermediário', () => {
    const totalDist = (w: number) =>
      generateWeeklyPlan(goal({ daysPerWeek: 3 }), 'intermediate', w)
        .sessions.reduce((s, x) => s + x.totalDistanceKm, 0)
    expect(totalDist(2)).toBeGreaterThan(totalDist(1))
    expect(totalDist(3)).toBeGreaterThan(totalDist(2))
  })

  it('semana 4 (deload): volume menor que semana 3', () => {
    const totalDist = (w: number) =>
      generateWeeklyPlan(goal({ daysPerWeek: 3 }), 'intermediate', w)
        .sessions.reduce((s, x) => s + x.totalDistanceKm, 0)
    expect(totalDist(4)).toBeLessThan(totalDist(3))
  })

  it('semana 7 (taper) tem volume menor que semana 6 (pico)', () => {
    const totalDist = (w: number) =>
      generateWeeklyPlan(goal({ daysPerWeek: 3 }), 'intermediate', w)
        .sessions.reduce((s, x) => s + x.totalDistanceKm, 0)
    expect(totalDist(7)).toBeLessThan(totalDist(6))
  })

  it('semana 8 (prova) é a de menor volume total', () => {
    const totalDist = (w: number) =>
      generateWeeklyPlan(goal({ daysPerWeek: 3 }), 'intermediate', w)
        .sessions.reduce((s, x) => s + x.totalDistanceKm, 0)
    const week8 = totalDist(8)
    for (let w = 1; w <= 7; w++) {
      expect(week8).toBeLessThan(totalDist(w))
    }
  })
})

// ─── generateWeeklyPlan — fases ──────────────────────────────────────────────

describe('generateWeeklyPlan — fases dos treinos', () => {
  it('todos os treinos têm pelo menos 1 fase', () => {
    const plan = generateWeeklyPlan(goal({ daysPerWeek: 5 }), 'intermediate')
    for (const session of plan.sessions) expect(session.phases.length).toBeGreaterThanOrEqual(1)
  })

  it('treino fácil tem 3 fases (aquecimento, rodagem, volta à calma)', () => {
    const easy = generateWeeklyPlan(goal(), 'intermediate').sessions.find((s) => s.type === 'easy')!
    expect(easy.phases).toHaveLength(3)
  })

  it('cada fase tem pace > 0 e distância > 0', () => {
    const plan = generateWeeklyPlan(goal({ daysPerWeek: 5 }), 'advanced')
    for (const session of plan.sessions) {
      for (const phase of session.phases) {
        expect(phase.paceSeconds).toBeGreaterThan(0)
        expect(phase.distanceKm).toBeGreaterThan(0)
      }
    }
  })

  it('paceLabel de cada fase está no formato "mm:ss /km"', () => {
    const plan = generateWeeklyPlan(goal(), 'beginner')
    for (const session of plan.sessions) {
      for (const phase of session.phases) {
        expect(phase.paceLabel).toMatch(/^\d+:\d{2} \/km$/)
      }
    }
  })
})

// ─── Casos extremos ───────────────────────────────────────────────────────────

describe('generateWeeklyPlan — casos extremos', () => {
  it('pace muito rápido (3:30 /km) nunca gera paces negativos ou abaixo de 1:00', () => {
    const plan = generateWeeklyPlan(goal({ targetPaceSeconds: 210 }), 'advanced')
    for (const session of plan.sessions) {
      expect(session.mainPaceSeconds).toBeGreaterThanOrEqual(60)
      for (const phase of session.phases) expect(phase.paceSeconds).toBeGreaterThanOrEqual(60)
    }
  })

  it('maratona (42 km, 16 semanas): longão nunca excede 42 km', () => {
    const marathonGoal = goal({ distanceKm: 42, daysPerWeek: 5, weeksToGoal: 16 })
    for (let w = 1; w <= 16; w++) {
      const plan = generateWeeklyPlan(marathonGoal, 'intermediate', w)
      const longRun = plan.sessions.find((s) => s.type === 'long')!
      expect(longRun.totalDistanceKm).toBeLessThanOrEqual(42)
      expect(longRun.totalDistanceKm).toBeGreaterThan(0)
    }
  })

  it('plano curto (4 semanas): todas as sessões têm distância positiva', () => {
    const shortGoal = goal({ weeksToGoal: 4 })
    for (const level of ['beginner', 'intermediate', 'advanced'] as FitnessLevel[]) {
      for (let w = 1; w <= 4; w++) {
        const plan = generateWeeklyPlan(shortGoal, level, w)
        for (const session of plan.sessions) expect(session.totalDistanceKm).toBeGreaterThan(0)
      }
    }
  })

  it('todas as combinações de nível × dias geram plano válido na semana 1', () => {
    for (const level of ['beginner', 'intermediate', 'advanced'] as FitnessLevel[]) {
      for (const days of [3, 4, 5] as const) {
        const plan = generateWeeklyPlan(goal({ daysPerWeek: days }), level, 1)
        expect(plan.sessions.length).toBe(days)
        for (const session of plan.sessions) {
          expect(session.totalDistanceKm).toBeGreaterThan(0)
          expect(session.estimatedDurationMinutes).toBeGreaterThan(0)
        }
      }
    }
  })
})
