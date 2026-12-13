import { expect, test } from 'claude-code/testing'
import { cells, columnWidths, pad, textWidth, wrap } from './table'

const LONG = 'Dejarlo condicionado a que el proyecto tenga apps Fiori elements y revisar docs/una/ruta/muy/larga/que/no/entra/en/la/columna/archivo.md'
const bare = (s: string) => s.replace(/\s+/g, '')

test('wrap conserva todo el texto y respeta el ancho', async () => {
  for (const width of [3, 8, 20, 48, 200]) {
    const lines = wrap(LONG, width)
    expect(bare(lines.join(''))).toBe(bare(LONG))
    expect(lines.every(l => textWidth(l) <= width)).toBe(true)
  }
})

test('las columnas entran en el ancho disponible', async () => {
  const rows = [['#', 'Problema', 'Arreglo'], ['7', LONG, LONG]]
  for (const room of [40, 76, 116, 400]) {
    const widths = columnWidths(rows, room) ?? []
    expect(widths.length).toBe(3)
    expect(widths.reduce((a, b) => a + b, 0) + 10 <= room).toBe(true)
    expect(widths[0]).toBe(3)
  }
  expect(columnWidths([Array(12).fill(LONG)], 60)).toBe(null)
})

test('celdas: pipe escapado, marcas, saltos y emojis', async () => {
  expect(cells('| a \\| b | **n** y `c` | x<br>y |').join('/')).toBe('a | b/n y c/x\ny')
  expect(textWidth('✅ ñ')).toBe(4)
  expect(textWidth(pad('✅', 6))).toBe(6)
})

const draw = async ($: any, on: any, columns: number, text: string) => {
  const ui = await $.ui.mount({
    plugin: 'terminal-color', component: 'AssistantMessage', requestId: 'm1', surface: 'terminal',
    viewport: { columns, rows: 40 }, props: { text, isFirstOfReply: true },
  })
  const found = await ui.findAll({ type: 'Text' })
  await ui.unmount()
  return found.map((t: any) => t.text as string)
}

const TABLE = `Antes\n\n| # | Arreglo |\n|---|---|\n| 7 | ${LONG} |\n| 8 | corto |\n\nDespués`

test('la tabla dibujada no corta texto, ancha o angosta', async ($, on) => {
  for (const columns of [20, 60, 120, 250]) {
    const texts = await draw($, on, columns, TABLE)
    const all = bare(texts.join('')).replace(/[│─┌┬┐├┼┤└┴┘]/g, '')
    expect(all.includes('…')).toBe(false)
    expect(all.includes(bare(LONG))).toBe(true)
    expect(all.includes('corto')).toBe(true)
    const rules = texts.filter((t: string) => /^[┌├└]/.test(t))
    expect(rules.every((t: string) => textWidth(t) <= columns - 4)).toBe(true)
  }
})
