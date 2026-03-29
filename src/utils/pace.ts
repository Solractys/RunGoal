/**
 * Converte string "mm:ss" para total de segundos por km
 */
export function parsePace(str: string): number {
  const parts = str.split(':')
  if (parts.length !== 2) return 0
  const minutes = parseInt(parts[0], 10)
  const seconds = parseInt(parts[1], 10)
  if (isNaN(minutes) || isNaN(seconds)) return 0
  return minutes * 60 + seconds
}

/**
 * Converte segundos por km para string "mm:ss"
 */
export function formatPace(seconds: number): string {
  const mins = Math.floor(seconds / 60)
  const secs = Math.round(seconds % 60)
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

/**
 * Adiciona offset em segundos ao pace (pode ser negativo para paces mais rápidos)
 */
export function addPaceOffset(paceSeconds: number, offsetSeconds: number): number {
  return Math.max(60, paceSeconds + offsetSeconds) // mínimo de 1:00 /km
}

/**
 * Estima duração em minutos dado distância e pace
 */
export function estimateDuration(distanceKm: number, paceSeconds: number): number {
  return Math.round((distanceKm * paceSeconds) / 60)
}

/**
 * Formata minutos como "Xh Ymin" ou "Ymin"
 */
export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return m > 0 ? `${h}h ${m}min` : `${h}h`
}

/**
 * Valida se string está no formato mm:ss e é razoável para corrida (3:00 a 12:00)
 */
export function isValidPace(str: string): boolean {
  const seconds = parsePace(str)
  return seconds >= 180 && seconds <= 720 // 3:00 a 12:00 /km
}

/**
 * Formata distância com uma casa decimal
 */
export function formatDistance(km: number): string {
  return `${km.toFixed(1)} km`
}
