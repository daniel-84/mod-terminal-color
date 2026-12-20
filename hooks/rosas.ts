// Tonos de rosa para tus mensajes. `/rosa N` los prueba en vivo; el de siempre es ROSA_FIJA.
export type Rosa = { name: string; text: string; bg: string }

export const ROSA_FIJA = 7 // 8. Neón

export const ROSAS: readonly Rosa[] = [
  { name: 'Rosa medio', text: '#ff8fc8', bg: '#2e1626' },
  { name: 'Pastel', text: '#ffc1e0', bg: '#2a1a24' },
  { name: 'Chicle', text: '#ff6eb4', bg: '#331428' },
  { name: 'Fucsia', text: '#ff4fa8', bg: '#3a0f2a' },
  { name: 'Magenta', text: '#ff5fd7', bg: '#2f1030' },
  { name: 'Salmón', text: '#ff9aa8', bg: '#2e1719' },
  { name: 'Lavanda', text: '#e8a0ff', bg: '#24162e' },
  { name: 'Neón', text: '#ff3fa0', bg: '#1a0a14' },
]

// Número de `/rosa` (1 a 8) a índice; null si no es válido.
export function rosaIndex(args: string): number | null {
  const n = Number(args.trim())
  return Number.isInteger(n) && n >= 1 && n <= ROSAS.length ? n - 1 : null
}

export function rosaList(current: number): string {
  return ROSAS.map((r, i) => `${i === current ? '▸' : ' '} ${i + 1}. ${r.name}  ${r.text} / ${r.bg}`).join('\n')
}
