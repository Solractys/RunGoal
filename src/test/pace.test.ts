import { describe, it, expect } from 'vitest'
import {
  parsePace,
  formatPace,
  addPaceOffset,
  estimateDuration,
  formatDuration,
  isValidPace,
  formatDistance,
} from '@/utils/pace'

// ─── parsePace ────────────────────────────────────────────────────────────────

describe('parsePace', () => {
  it('converte "6:00" para 360 segundos', () => {
    expect(parsePace('6:00')).toBe(360)
  })

  it('converte "5:30" para 330 segundos', () => {
    expect(parsePace('5:30')).toBe(330)
  })

  it('converte "10:45" para 645 segundos', () => {
    expect(parsePace('10:45')).toBe(645)
  })

  it('converte "3:00" (pace mínimo razoável) para 180 segundos', () => {
    expect(parsePace('3:00')).toBe(180)
  })

  it('retorna 0 para string sem separador ":"', () => {
    expect(parsePace('600')).toBe(0)
  })

  it('retorna 0 para string vazia', () => {
    expect(parsePace('')).toBe(0)
  })

  it('retorna 0 para formato inválido com múltiplos ":"', () => {
    expect(parsePace('5:30:00')).toBe(0)
  })

  it('retorna 0 para partes não numéricas', () => {
    expect(parsePace('a:bc')).toBe(0)
  })

  it('lida com segundos com zero à esquerda "6:05"', () => {
    expect(parsePace('6:05')).toBe(365)
  })
})

// ─── formatPace ───────────────────────────────────────────────────────────────

describe('formatPace', () => {
  it('converte 360 segundos para "6:00"', () => {
    expect(formatPace(360)).toBe('6:00')
  })

  it('converte 330 segundos para "5:30"', () => {
    expect(formatPace(330)).toBe('5:30')
  })

  it('mantém zero à esquerda nos segundos: 365 → "6:05"', () => {
    expect(formatPace(365)).toBe('6:05')
  })

  it('converte 180 segundos para "3:00"', () => {
    expect(formatPace(180)).toBe('3:00')
  })

  it('arredonda frações de segundo: 361.7 → "6:02"', () => {
    expect(formatPace(361.7)).toBe('6:02')
  })

  it('é inverso de parsePace para valores inteiros', () => {
    const values = ['5:00', '6:30', '7:15', '10:00']
    for (const v of values) {
      expect(formatPace(parsePace(v))).toBe(v)
    }
  })
})

// ─── addPaceOffset ────────────────────────────────────────────────────────────

describe('addPaceOffset', () => {
  it('soma offset positivo ao pace (treino leve)', () => {
    expect(addPaceOffset(360, 90)).toBe(450) // 6:00 + 1:30 = 7:30
  })

  it('subtrai offset negativo ao pace (treino rápido)', () => {
    expect(addPaceOffset(360, -30)).toBe(330) // 6:00 - 0:30 = 5:30
  })

  it('respeita o mínimo de 60 segundos (1:00 /km)', () => {
    expect(addPaceOffset(90, -60)).toBe(60)  // 1:30 - 1:00 não vai abaixo de 1:00
    expect(addPaceOffset(60, -100)).toBe(60) // força o mínimo
  })

  it('offset zero retorna o mesmo pace', () => {
    expect(addPaceOffset(330, 0)).toBe(330)
  })
})

// ─── estimateDuration ─────────────────────────────────────────────────────────

describe('estimateDuration', () => {
  it('5 km a 6:00 /km = 30 min', () => {
    expect(estimateDuration(5, 360)).toBe(30)
  })

  it('10 km a 5:00 /km = 50 min', () => {
    expect(estimateDuration(10, 300)).toBe(50)
  })

  it('21 km a 6:00 /km ≈ 126 min', () => {
    expect(estimateDuration(21, 360)).toBe(126)
  })

  it('arredonda para o minuto mais próximo', () => {
    // 3.5 km a 6:00 = 21 min
    expect(estimateDuration(3.5, 360)).toBe(21)
  })

  it('distância zero retorna 0', () => {
    expect(estimateDuration(0, 360)).toBe(0)
  })
})

// ─── formatDuration ───────────────────────────────────────────────────────────

describe('formatDuration', () => {
  it('exibe minutos quando < 60', () => {
    expect(formatDuration(45)).toBe('45 min')
    expect(formatDuration(1)).toBe('1 min')
  })

  it('exibe "1h" para exatamente 60 minutos', () => {
    expect(formatDuration(60)).toBe('1h')
  })

  it('exibe "1h 30min" para 90 minutos', () => {
    expect(formatDuration(90)).toBe('1h 30min')
  })

  it('exibe "2h" para 120 minutos', () => {
    expect(formatDuration(120)).toBe('2h')
  })

  it('exibe "3h 15min" para 195 minutos', () => {
    expect(formatDuration(195)).toBe('3h 15min')
  })
})

// ─── isValidPace ──────────────────────────────────────────────────────────────

describe('isValidPace', () => {
  it('aceita "6:00" (pace típico)', () => {
    expect(isValidPace('6:00')).toBe(true)
  })

  it('aceita "3:00" (limite inferior)', () => {
    expect(isValidPace('3:00')).toBe(true)
  })

  it('aceita "12:00" (limite superior)', () => {
    expect(isValidPace('12:00')).toBe(true)
  })

  it('rejeita "2:59" (muito rápido)', () => {
    expect(isValidPace('2:59')).toBe(false)
  })

  it('rejeita "12:01" (muito lento)', () => {
    expect(isValidPace('12:01')).toBe(false)
  })

  it('rejeita string vazia', () => {
    expect(isValidPace('')).toBe(false)
  })

  it('rejeita formato inválido "6 minutos"', () => {
    expect(isValidPace('6 minutos')).toBe(false)
  })
})

// ─── formatDistance ───────────────────────────────────────────────────────────

describe('formatDistance', () => {
  it('exibe uma casa decimal: 5 → "5.0 km"', () => {
    expect(formatDistance(5)).toBe('5.0 km')
  })

  it('exibe uma casa decimal: 10.5 → "10.5 km"', () => {
    expect(formatDistance(10.5)).toBe('10.5 km')
  })

  it('arredonda para uma casa decimal: 3.14 → "3.1 km"', () => {
    expect(formatDistance(3.14)).toBe('3.1 km')
  })

  it('lida com zero: 0 → "0.0 km"', () => {
    expect(formatDistance(0)).toBe('0.0 km')
  })
})
