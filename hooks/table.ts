// Cálculo de las tablas: separar celdas, repartir el ancho y ajustar el texto.
// Ninguna función recorta contenido: lo que no entra sigue en la línea de abajo.

const MIN_COL = 8 // ancho mínimo de una columna que tuvo que achicarse

const WIDE = /\p{Emoji_Presentation}|[ᄀ-ᅟ⺀-꓏가-힣豈-﫿︰-﹯＀-｠￠-￦]|[\u{20000}-\u{3fffd}]/u
const ZERO = /^[\p{Mn}\p{Me}\p{Cf}]+$/u

const graphemes = new Intl.Segmenter('es', { granularity: 'grapheme' })
const split = (text: string): string[] => Array.from(graphemes.segment(text), s => s.segment)

// Columnas que ocupa el texto en la terminal (emojis y caracteres CJK ocupan dos)
export function textWidth(text: string): number {
  let width = 0
  for (const g of split(text)) width += ZERO.test(g) ? 0 : WIDE.test(g) || g.includes('️') ? 2 : 1
  return width
}

export const pad = (text: string, width: number): string => text + ' '.repeat(Math.max(0, width - textWidth(text)))

// Celdas de una fila markdown, sin las marcas de negrita y código. `\|` es texto, no separador.
export function cells(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/(?<!\\)\|$/, '')
    .split(/(?<!\\)\|/)
    .map(c =>
      c
        .trim()
        .replace(/\\\|/g, '|')
        .replace(/\*\*(.+?)\*\*/g, '$1')
        .replace(/`([^`]*)`/g, '$1')
        .replace(/<br\s*\/?>/gi, '\n'),
    )
}

// Parte el texto en líneas de hasta `width` columnas, por palabras; una palabra
// más larga que la columna (una ruta, una URL) se parte donde haga falta.
export function wrap(text: string, width: number): string[] {
  const out: string[] = []
  for (const paragraph of text.split('\n')) {
    let line = ''
    let used = 0
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      const size = textWidth(word)
      if (used > 0 && used + 1 + size <= width) {
        line += ` ${word}`
        used += 1 + size
        continue
      }
      if (used > 0) out.push(line)
      line = ''
      used = 0
      for (const g of split(word)) {
        const w = textWidth(g)
        if (used > 0 && used + w > width) {
          out.push(line)
          line = ''
          used = 0
        }
        line += g
        used += w
      }
    }
    out.push(line)
  }
  return out
}

// Ancho de cada columna para que la tabla entre en `room`, o null si no entra ni
// achicando. Las columnas cortas conservan su ancho; las largas se reparten el resto.
export function columnWidths(rows: string[][], room: number): number[] | null {
  const count = Math.max(...rows.map(r => r.length))
  const natural = Array.from({ length: count }, (_, c) =>
    Math.max(3, ...rows.map(r => Math.max(...(r[c] ?? '').split('\n').map(textWidth)))),
  )
  let left = room - (3 * count + 1) // bordes y espacios
  if (natural.reduce((a, b) => a + b, 0) <= left) return natural
  if (natural.reduce((a, b) => a + Math.min(b, MIN_COL), 0) > left) return null

  const widths = [...natural]
  let pending = natural.map((_, c) => c)
  while (pending.length > 0) {
    const share = Math.floor(left / pending.length)
    const fits = pending.filter(c => (natural[c] ?? 0) <= share)
    if (fits.length === 0) {
      let extra = left - share * pending.length
      for (const c of pending) widths[c] = share + (extra-- > 0 ? 1 : 0)
      break
    }
    for (const c of fits) left -= natural[c] ?? 0
    pending = pending.filter(c => !fits.includes(c))
  }
  return widths
}
