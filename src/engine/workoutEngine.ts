import type { FitnessLevel, UserGoal, WorkoutSession, WeeklyPlan, WorkoutPhase } from '@/types'
import { addPaceOffset, estimateDuration, formatPace } from '@/utils/pace'

// ─── Config por nível ────────────────────────────────────────────────────────
//
// Volume ancorado no condicionamento atual do corredor, não na distância-alvo.
// Progressão limitada a ~7-9%/semana (dentro da regra dos 10%).
// Ref: Pfitzinger, Hal Higdon, Jack Daniels.

interface LevelConfig {
  weeklyBase: number    // km/semana no início do plano
  weeklyPeak: number    // km/semana máximo atingível
  progression: number   // aumento semanal (≤ 10%)
  longRunStart: number  // fração da meta para o longão na semana 1
  longRunMin: number    // distância mínima absoluta do longão (km)
}

const LEVEL_CONFIG: Record<FitnessLevel, LevelConfig> = {
  beginner:     { weeklyBase: 12, weeklyPeak: 22, progression: 0.07, longRunStart: 0.40, longRunMin: 2.5 },
  intermediate: { weeklyBase: 26, weeklyPeak: 48, progression: 0.09, longRunStart: 0.50, longRunMin: 4.0 },
  advanced:     { weeklyBase: 44, weeklyPeak: 72, progression: 0.09, longRunStart: 0.65, longRunMin: 6.0 },
}

// Deload a cada 4ª semana (apenas para planos ≥ 7 semanas)
const DELOAD_FACTOR = 0.85
const MIN_WEEKS_FOR_DELOAD = 7

// Longão não passa de 30% do volume semanal E de 85% da meta no pico de build
const LONG_RUN_MAX_PCT = 0.30
const LONG_RUN_PEAK_PCT = 0.85

// Distribuição das sessões como % do volume semanal (exceto longão, calculado à parte)
const SESSION_PCT = {
  3: { easy: 0.28, fartlek: 0.22 },
  4: { easy: 0.24, fartlek: 0.20, strength: 0.16 },
  5: { easy: 0.20, fartlek: 0.18, strength: 0.13, regenerative: 0.10 },
} as const

function round1(n: number): number {
  return Math.round(n * 10) / 10
}

// ─── Volume semanal ───────────────────────────────────────────────────────────

/**
 * Retorna o array de volumes semanais (km) para todo o plano.
 * Índice 0 = semana 1. Aplica build, deload e taper.
 *
 * Regras:
 * - Últimas 2 semanas = taper (70% e 50% do último pico de build)
 * - A cada 4ª semana de build = deload (85% da semana anterior), apenas se plan ≥ 7 semanas
 * - Demais semanas = progressão de `progression`%/semana até `weeklyPeak`
 */
export function buildVolumeSchedule(level: FitnessLevel, totalWeeks: number): number[] {
  const { weeklyBase, weeklyPeak, progression } = LEVEL_CONFIG[level]
  const schedule: number[] = []
  let buildCount = 0
  let lastBuildVolume = weeklyBase

  for (let w = 1; w <= totalWeeks; w++) {
    const weeksFromEnd = totalWeeks - w
    const cycle = (w - 1) % 4
    const isDeloadWeek = totalWeeks >= MIN_WEEKS_FOR_DELOAD && cycle === 3

    if (weeksFromEnd === 0) {
      // Semana de prova: volume leve para chegar descansado
      schedule.push(round1(lastBuildVolume * 0.50))
    } else if (weeksFromEnd === 1) {
      // Taper pré-prova
      schedule.push(round1(lastBuildVolume * 0.70))
    } else if (isDeloadWeek) {
      // Deload: 85% da semana anterior
      const prev = schedule[schedule.length - 1] ?? weeklyBase
      schedule.push(round1(prev * DELOAD_FACTOR))
    } else {
      buildCount++
      const volume = round1(Math.min(weeklyBase * Math.pow(1 + progression, buildCount - 1), weeklyPeak))
      lastBuildVolume = volume
      schedule.push(volume)
    }
  }

  return schedule
}

// ─── Distância do longão ──────────────────────────────────────────────────────

/**
 * Calcula a distância do longão para uma semana específica.
 *
 * Estratégia:
 * - Cresce linearmente de `longRunStart * goalDist` até `85% da meta` ao longo das semanas de build
 * - Deload: 85% da distância de build equivalente
 * - Taper: 70% e 50% da meta
 * - Cap: min(30% do volume semanal, 85% da meta)
 * - Mínimo absoluto: 2 km
 */
export function getLongRunDistance(
  goal: UserGoal,
  level: FitnessLevel,
  weekNumber: number,
  weeklyVolume: number,
): number {
  const { longRunStart, longRunMin, progression } = LEVEL_CONFIG[level]
  const { distanceKm: goalDist, weeksToGoal } = goal
  const weeksFromEnd = weeksToGoal - weekNumber

  // Taper
  if (weeksFromEnd === 0) return round1(goalDist * 0.50)
  if (weeksFromEnd === 1) return round1(goalDist * 0.70)

  // Número total de semanas de build efetivo (excluindo deloads e taper)
  const totalBuildWeeks = weeksToGoal - 2
  const deloadCount = weeksToGoal >= MIN_WEEKS_FOR_DELOAD
    ? Math.floor(totalBuildWeeks / 4)
    : 0
  const effectiveBuildCount = Math.max(1, totalBuildWeeks - deloadCount)

  // Semana de build efetiva atual
  const cycle = (weekNumber - 1) % 4
  const isDeload = weeksToGoal >= MIN_WEEKS_FOR_DELOAD && cycle === 3
  const deloadsBefore = weeksToGoal >= MIN_WEEKS_FOR_DELOAD
    ? Math.floor((weekNumber - 1) / 4)
    : 0
  const effectiveBuildWeek = weekNumber - deloadsBefore

  // Limites
  const longStart = Math.max(goalDist * longRunStart, longRunMin)
  const longPeak = goalDist * LONG_RUN_PEAK_PCT

  // Interpolação linear entre start e peak ao longo das semanas de build
  const fraction = effectiveBuildCount > 1
    ? (effectiveBuildWeek - 1) / (effectiveBuildCount - 1)
    : 1.0
  const buildDist = longStart + fraction * (longPeak - longStart)

  // Deload reduz o longão junto com o volume geral
  const dist = isDeload ? buildDist * DELOAD_FACTOR : buildDist

  // Cap duplo: 30% do volume semanal e máximo da meta
  // Mínimo absoluto de 2 km
  return round1(Math.max(Math.min(dist, weeklyVolume * LONG_RUN_MAX_PCT, goalDist), 2.0))
}

// ─── Helpers internos ────────────────────────────────────────────────────────

function makePhase(name: string, description: string, paceSeconds: number, distanceKm: number): WorkoutPhase {
  return {
    name,
    description,
    paceSeconds,
    paceLabel: `${formatPace(paceSeconds)} /km`,
    distanceKm: round1(distanceKm),
    durationMinutes: estimateDuration(distanceKm, paceSeconds),
  }
}

// ─── Geradores de sessão ──────────────────────────────────────────────────────

function generateEasySession(goal: UserGoal, level: FitnessLevel, distance: number, id: string): WorkoutSession {
  const pace = addPaceOffset(goal.targetPaceSeconds, 105) // +1:45 /km
  const warmup = 0.5
  const cooldown = 0.5
  const main = Math.max(0.5, distance - warmup - cooldown)
  const levelLabel = level === 'beginner' ? 'iniciante' : level === 'intermediate' ? 'intermediário' : 'avançado'

  const phases: WorkoutPhase[] = [
    makePhase('Aquecimento', 'Caminhada rápida ou trote muito leve para preparar o corpo.', addPaceOffset(pace, 60), warmup),
    makePhase('Rodagem leve', 'Corra em ritmo confortável, conseguindo manter uma conversa.', pace, main),
    makePhase('Volta à calma', 'Trote bem leve seguido de alongamento.', addPaceOffset(pace, 60), cooldown),
  ]

  return {
    id,
    name: 'Rodagem Leve',
    type: 'easy',
    totalDistanceKm: distance,
    mainPaceSeconds: pace,
    paceLabel: `${formatPace(pace)} /km`,
    phases,
    descriptionText: `Treino de recuperação ativa a ${formatPace(pace)} /km. Ideal para o nível ${levelLabel}: melhora a base aeróbica sem gerar fadiga acumulada. Mantenha uma conversa durante todo o treino.`,
    estimatedDurationMinutes: phases.reduce((s, p) => s + (p.durationMinutes ?? 0), 0),
  }
}

function generateFartlekSession(goal: UserGoal, distance: number, id: string): WorkoutSession {
  const fastPace = addPaceOffset(goal.targetPaceSeconds, -30)  // -0:30
  const slowPace = addPaceOffset(goal.targetPaceSeconds, 60)   // +1:00
  const warmup = 1.0
  const cooldown = 0.8
  const main = Math.max(1.0, distance - warmup - cooldown)
  const rounds = Math.max(3, Math.floor(main / 0.6))

  const phases: WorkoutPhase[] = [
    makePhase('Aquecimento', 'Trote leve por 10 minutos.', addPaceOffset(goal.targetPaceSeconds, 90), warmup),
    makePhase(
      `Fartlek (${rounds}x)`,
      `${rounds} blocos: 1 min rápido a ${formatPace(fastPace)} /km, 1 min leve a ${formatPace(slowPace)} /km. Sem pausa completa.`,
      fastPace,
      main,
    ),
    makePhase('Volta à calma', 'Trote suave para normalizar a frequência cardíaca.', addPaceOffset(goal.targetPaceSeconds, 90), cooldown),
  ]

  return {
    id,
    name: 'Fartlek de Qualidade',
    type: 'fartlek',
    totalDistanceKm: distance,
    mainPaceSeconds: fastPace,
    paceLabel: `${formatPace(fastPace)}–${formatPace(slowPace)} /km`,
    phases,
    descriptionText: `Treino de qualidade com variação de ritmo. Alterne ${rounds} blocos rápidos a ${formatPace(fastPace)} /km com recuperação ativa a ${formatPace(slowPace)} /km. Desenvolve potência aeróbica e familiaridade com o ritmo de prova.`,
    estimatedDurationMinutes: phases.reduce((s, p) => s + (p.durationMinutes ?? 0), 0),
  }
}

function generateStrengthSession(goal: UserGoal, level: FitnessLevel, distance: number, id: string): WorkoutSession {
  const pace = addPaceOffset(goal.targetPaceSeconds, 45)
  const warmup = 0.8
  const cooldown = 0.7
  const main = Math.max(0.8, distance - warmup - cooldown)
  const hillReps = level === 'beginner' ? 4 : level === 'intermediate' ? 6 : 8

  const phases: WorkoutPhase[] = [
    makePhase('Aquecimento', 'Trote leve em terreno plano.', addPaceOffset(pace, 60), warmup),
    makePhase(
      `Tiros de subida (${hillReps}x)`,
      `${hillReps} tiros de 80–100m em aclive com esforço máximo. Desça caminhando para recuperação.`,
      addPaceOffset(goal.targetPaceSeconds, -50),
      main,
    ),
    makePhase('Volta à calma', 'Trote suave + fortalecimento (agachamento, afundo, panturrilha).', addPaceOffset(pace, 60), cooldown),
  ]

  return {
    id,
    name: 'Tiros de Força',
    type: 'strength',
    totalDistanceKm: distance,
    mainPaceSeconds: pace,
    paceLabel: `${formatPace(pace)} /km`,
    phases,
    descriptionText: `Treino de força muscular com ${hillReps} tiros em aclive. Constrói potência nas pernas e melhora a economia de corrida.`,
    estimatedDurationMinutes: phases.reduce((s, p) => s + (p.durationMinutes ?? 0), 0) + hillReps,
  }
}

function generateRegenerativeSession(goal: UserGoal, distance: number, id: string): WorkoutSession {
  const pace = addPaceOffset(goal.targetPaceSeconds, 120) // +2:00

  const phases: WorkoutPhase[] = [
    makePhase('Trote regenerativo', 'Ritmo muito suave, quase conversando. O objetivo é circular sangue, não gerar esforço.', pace, distance),
  ]

  return {
    id,
    name: 'Regenerativo',
    type: 'regenerative',
    totalDistanceKm: distance,
    mainPaceSeconds: pace,
    paceLabel: `${formatPace(pace)} /km`,
    phases,
    descriptionText: `Recuperação ativa a ${formatPace(pace)} /km. Mantém o hábito sem sobrecarregar o corpo entre treinos intensos.`,
    estimatedDurationMinutes: estimateDuration(distance, pace),
  }
}

function generateLongSession(goal: UserGoal, level: FitnessLevel, distance: number, id: string): WorkoutSession {
  const pace = addPaceOffset(
    goal.targetPaceSeconds,
    level === 'beginner' ? 75 : level === 'intermediate' ? 60 : 45,
  )
  const warmup = 0.5
  const cooldown = 0.5
  const main = Math.max(1.0, distance - warmup - cooldown)

  const phases: WorkoutPhase[] = [
    makePhase('Aquecimento', 'Primeiros 5 minutos mais devagar para aquecer.', addPaceOffset(pace, 30), warmup),
    makePhase('Corrida longa', `Ritmo constante e confortável de ${formatPace(pace)} /km. Hidrate a cada 15–20 min.`, pace, main),
    makePhase('Volta à calma', 'Reduza o ritmo gradualmente nos últimos 5 minutos.', addPaceOffset(pace, 30), cooldown),
  ]

  return {
    id,
    name: 'Corrida Longa',
    type: 'long',
    totalDistanceKm: distance,
    mainPaceSeconds: pace,
    paceLabel: `${formatPace(pace)} /km`,
    phases,
    descriptionText: `O treino mais importante da semana: ${distance} km a ${formatPace(pace)} /km. Desenvolve resistência aeróbica e preparo mental rumo à meta de ${goal.distanceKm} km.`,
    estimatedDurationMinutes: phases.reduce((s, p) => s + (p.durationMinutes ?? 0), 0),
  }
}

// ─── Gerador principal ────────────────────────────────────────────────────────

export function generateWeeklyPlan(
  goal: UserGoal,
  level: FitnessLevel,
  weekNumber: number = 1,
): WeeklyPlan {
  const schedule = buildVolumeSchedule(level, goal.weeksToGoal)
  const weeklyVolume = schedule[weekNumber - 1] ?? schedule[0]

  const longDist = getLongRunDistance(goal, level, weekNumber, weeklyVolume)
  const pct = SESSION_PCT[goal.daysPerWeek]

  const sessions: WorkoutSession[] = []

  if (goal.daysPerWeek === 3) {
    const p = SESSION_PCT[3]
    sessions.push(generateEasySession(goal, level, round1(weeklyVolume * p.easy), `w${weekNumber}-1`))
    sessions.push(generateFartlekSession(goal, round1(weeklyVolume * p.fartlek), `w${weekNumber}-2`))
    sessions.push(generateLongSession(goal, level, longDist, `w${weekNumber}-3`))
  } else if (goal.daysPerWeek === 4) {
    const p = SESSION_PCT[4]
    sessions.push(generateEasySession(goal, level, round1(weeklyVolume * p.easy), `w${weekNumber}-1`))
    sessions.push(generateFartlekSession(goal, round1(weeklyVolume * p.fartlek), `w${weekNumber}-2`))
    sessions.push(generateStrengthSession(goal, level, round1(weeklyVolume * p.strength), `w${weekNumber}-3`))
    sessions.push(generateLongSession(goal, level, longDist, `w${weekNumber}-4`))
  } else {
    const p = SESSION_PCT[5]
    sessions.push(generateEasySession(goal, level, round1(weeklyVolume * p.easy), `w${weekNumber}-1`))
    sessions.push(generateFartlekSession(goal, round1(weeklyVolume * p.fartlek), `w${weekNumber}-2`))
    sessions.push(generateStrengthSession(goal, level, round1(weeklyVolume * p.strength), `w${weekNumber}-3`))
    sessions.push(generateRegenerativeSession(goal, round1(weeklyVolume * p.regenerative), `w${weekNumber}-4`))
    sessions.push(generateLongSession(goal, level, longDist, `w${weekNumber}-5`))
  }

  // Garante que pct foi usado (evita warning TS de variável não usada)
  void pct

  return { weekNumber, totalWeeks: goal.weeksToGoal, sessions }
}
