import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'
import { cells, columnWidths, pad, wrap } from './table'
import { toolIcon, toolLabel } from './icons'

// Effort de la sesión, leído en cada paso del modelo del hilo principal
const effortAtom = atom({ plugin: 'terminal-color', key: 'effort' } as const, null)

// Paleta (similar a la captura)
const C = {
  user: '#5fd4d0', // tu mensaje (turquesa)
  userBg: '#142a2c',
  read: '#6aa9e8', // leer / buscar
  edit: '#f0a030', // editar / escribir
  cmd: '#a08ce8', // comandos
  ok: '#3fbf8f', // éxito
  warn: '#f5c56b', // resaltado y avisos
  err: '#e05a5a',
  muted: '#8a8a8a',
}

const READ = new Set(['Read', 'Grep', 'Glob', 'WebFetch', 'WebSearch', 'ToolSearch', 'LSP'])
const EDIT = new Set(['Edit', 'Write', 'NotebookEdit', 'MultiEdit'])
const CMD = new Set(['Bash', 'PowerShell', 'Monitor', 'Skill', 'Agent'])

function toolColor(tool: string): string {
  if (READ.has(tool)) return C.read
  if (EDIT.has(tool)) return C.edit
  if (CMD.has(tool)) return C.cmd
  return C.ok
}

function summary(input: unknown): string {
  if (input === null || typeof input !== 'object') return ''
  const i = input as Record<string, unknown>
  const v = i.file_path ?? i.command ?? i.pattern ?? i.url ?? i.query ?? i.skill ?? i.description ?? i.notebook_path
  if (typeof v !== 'string') return ''
  const one = v.split('\n')[0] ?? ''
  return one.length > 80 ? `${one.slice(0, 77)}...` : one
}

function shortPath(p: string): string {
  const parts = p.split(String.fromCharCode(92)).join('/').split('/').filter(Boolean)
  return parts.length <= 2 ? p : `…/${parts.slice(-2).join('/')}`
}

// ---- Tablas markdown con bordes de color ----
const TABLE_BORDER = C.cmd // violeta
const TABLE_HEADER = C.read // azul
const MARGIN = 4 // viñeta de la respuesta y aire a la derecha

type Segment = { kind: 'md'; text: string } | { kind: 'table'; header: string[]; rows: string[][] }

const isRow = (l: string): boolean => /^\s*\|.*\|\s*$/.test(l)
const isSep = (l: string): boolean => /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/.test(l)

// Separa el texto en trozos markdown y tablas (fuera de bloques de código)
function split(text: string): Segment[] {
  const lines = text.split('\n')
  const out: Segment[] = []
  let buf: string[] = []
  let inFence = false
  const flush = (): void => {
    if (buf.length > 0) out.push({ kind: 'md', text: buf.join('\n') })
    buf = []
  }
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i] ?? ''
    if (/^\s*(```|~~~)/.test(line)) inFence = !inFence
    if (!inFence && isRow(line) && isSep(lines[i + 1] ?? '')) {
      flush()
      const header = cells(line)
      const rows: string[][] = []
      i += 2
      while (i < lines.length && isRow(lines[i] ?? '')) {
        rows.push(cells(lines[i] ?? ''))
        i++
      }
      i--
      out.push({ kind: 'table', header, rows })
      continue
    }
    buf.push(line)
  }
  flush()
  return out
}

// "claude-opus-5-5" -> "Opus 5.5"; si ya viene legible, se deja igual
function prettyModel(model: string): string {
  const m = /^(?:claude-)?([a-z]+)-(\d+)(?:-(\d{1,2}))?(?:-\d{6,})?(?:\[.*\])?$/i.exec(model)
  if (m === null) return model
  const family = m[1] ?? ''
  const version = m[3] === undefined ? m[2] : `${m[2]}.${m[3]}`
  return `${family.charAt(0).toUpperCase()}${family.slice(1)} ${version}`
}

export const register: Register = on => {
  let branch: string | null = null
  let branchFor = ''

  on('turn.step', async function* ($, e, next) {
    if (e.agentId === undefined && e.effort !== undefined) {
      const level = String(e.effort)
      if ((await read($, effortAtom)) !== level) {
        await update($, effortAtom, () => level)
      }
    }
    return yield* next(e)
  })

  // Respuestas con tablas: las tablas se dibujan con bordes de color, el resto como markdown normal
  on('ui.render', { component: 'AssistantMessage' }, ($, e, next) => {
    if (e.surface !== 'terminal' || !/\n\s*\|?\s*:?-{3,}/.test(e.props.text)) {
      return next(e)
    }
    const segments = split(e.props.text)
    if (!segments.some(s => s.kind === 'table')) {
      return next(e)
    }
    const { Box, Text, Markdown } = $.ui.resolve(e)

    const room = (e.viewport?.columns ?? 80) - MARGIN

    // Terminal muy angosta para tantas columnas: cada fila como una lista "encabezado: valor"
    const list = (header: string[], rows: string[][], key: number) => (
      <Box key={`t${key}`} flexDirection="column" marginY={1}>
        {rows.map((r, i) => (
          <Box key={`r${i}`} flexDirection="column">
            {i === 0 ? null : <Text color={TABLE_BORDER}>{'─'.repeat(Math.max(1, Math.min(room, 40)))}</Text>}
            {r.map((value, c) => (
              <Text key={`r${i}-${c}`}>
                <Text color={TABLE_HEADER} bold>{header[c] ? `${header[c]}: ` : ''}</Text>
                {value}
              </Text>
            ))}
          </Box>
        ))}
      </Box>
    )

    const table = (header: string[], rows: string[][], key: number) => {
      const widths = columnWidths([header, ...rows], room)
      if (widths === null) return list(header, rows, key)
      const rule = (l: string, m: string, r: string) => (
        <Text color={TABLE_BORDER}>{l + widths.map(w => '─'.repeat(w + 2)).join(m) + r}</Text>
      )
      // Una fila ocupa tantas líneas como su celda más alta
      const row = (lines: string[][], isHeader: boolean, k: string) => {
        const height = Math.max(...lines.map(l => l.length))
        return Array.from({ length: height }, (_, y) => (
          <Box key={`${k}-${y}`}>
            {widths.map((w, c) => (
              <Box key={`${k}-${y}-${c}`}>
                <Text color={TABLE_BORDER}>{c === 0 ? '│ ' : ' │ '}</Text>
                <Text color={isHeader ? TABLE_HEADER : undefined} bold={isHeader}>
                  {pad(lines[c]?.[y] ?? '', w)}
                </Text>
              </Box>
            ))}
            <Text color={TABLE_BORDER}>{' │'}</Text>
          </Box>
        ))
      }
      const wrapRow = (r: string[]) => widths.map((w, c) => wrap(r[c] ?? '', w))
      const wrapped = rows.map(wrapRow)
      // Con filas de varias líneas, una raya entre filas evita confundirlas
      const isTall = wrapped.some(r => r.some(l => l.length > 1))
      return (
        <Box key={`t${key}`} flexDirection="column" marginY={1}>
          {rule('┌', '┬', '┐')}
          {row(wrapRow(header), true, 'h')}
          {rule('├', '┼', '┤')}
          {wrapped.map((r, i) => (
            <Box key={`r${i}`} flexDirection="column">
              {isTall && i > 0 ? rule('├', '┼', '┤') : null}
              {row(r, false, `r${i}`)}
            </Box>
          ))}
          {rule('└', '┴', '┘')}
        </Box>
      )
    }

    const body = segments.map((s, i) =>
      s.kind === 'table' ? table(s.header, s.rows, i) : s.text.trim() === '' ? null : <Markdown key={`m${i}`} text={s.text} />,
    )

    return (
      <Box flexDirection="row" marginTop={1}>
        <Text>{e.props.isFirstOfReply ? '● ' : '  '}</Text>
        <Box flexDirection="column" flexShrink={1}>
          {body}
        </Box>
      </Box>
    )
  })

  // Tu mensaje: barra turquesa + fondo oscuro verdoso
  on('ui.render', { component: 'UserMessage' }, ($, e, next) => {
    if (e.surface !== 'terminal' || e.props.origin.kind !== 'composer' || e.props.text.trim() === '') {
      return next(e)
    }
    const { Box, Text } = $.ui.resolve(e)

    return (
      <Box backgroundColor={C.userBg} width="100%" paddingRight={1}>
        <Text color={C.user} backgroundColor={C.userBg}>{'▌ > '}</Text>
        <Text color={C.user} backgroundColor={C.userBg}>{e.props.text}</Text>
      </Box>
    )
  })

  // Filas de herramientas coloreadas por tipo
  on('ui.render', { component: 'ToolUse' }, ($, e, next) => {
    if (e.surface !== 'terminal' || e.props.isExpanded === true) {
      return next(e)
    }
    const { Box, Text } = $.ui.resolve(e)
    const color = e.props.isErrored ? C.err : toolColor(e.props.tool)
    const arg = summary(e.props.input)
    const label = toolLabel(e.props.tool, e.props.input, arg)
    const state = e.props.isInterrupted ? '  interrumpido' : e.props.isRunning ? '  …' : ''

    return (
      <Box>
        <Text color={color}>{`${toolIcon(e.props.tool)} `}</Text>
        <Text color={color} bold>{label}</Text>
        <Text color={C.muted}>{state}</Text>
      </Box>
    )
  })

  // Status line con píldoras: modelo, contexto, carpeta y rama
  on('ui.render', { component: 'StatusLine' }, async ($, e, next) => {
    if (e.surface !== 'terminal' || e.props.isManaged || e.props.maxRows < 1) {
      return next(e)
    }
    const { Box, Text } = $.ui.resolve(e)
    const [model, usage, cwd] = await Promise.all([$.session.model(), $.session.usage(), $.session.cwd()])

    if (branchFor !== cwd) {
      branchFor = cwd
      try {
        branch = (await $.vcs.detect({ path: cwd }))?.branch ?? null
      } catch {
        branch = null
      }
    }
    const pct = usage.context.percent
    const ctxColor = pct !== undefined && pct !== null && pct >= 80 ? C.warn : C.cmd
    // Effort: el del último paso del modelo; si no llegó, la variable o el setting
    let effort: unknown = await read($, effortAtom)
    if (effort === null) effort = await $.env.get('CLAUDE_EFFORT')
    if (effort === undefined) effort = await $.settings.read({ key: 'effortLevel' })
    const level = typeof effort === 'string' && effort !== '' ? `${effort.charAt(0).toUpperCase()}${effort.slice(1)}` : null
    const name = level === null ? prettyModel(model) : `${prettyModel(model)} ${level}`

    return (
      <Box gap={1}>
        <Text backgroundColor={C.ok} color="#0b1f17">{` ${name} `}</Text>
        {pct === undefined || pct === null ? null : (
          <Text backgroundColor={ctxColor} color="#17122b">{` contexto ${Math.round(pct)}% `}</Text>
        )}
        <Text color={C.muted}>{shortPath(cwd)}</Text>
        {branch === null ? null : <Text color={C.warn}>{` ${branch}`}</Text>}
      </Box>
    )
  })
}
