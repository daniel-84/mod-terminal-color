// Emoji al inicio de las filas de herramientas que lanzan agentes o skills,
// para encontrarlas rápido en pantalla. Las demás conservan el punto de color.
const AGENT = new Set(['Agent', 'Task'])

export function toolIcon(tool: string): string {
  if (AGENT.has(tool)) return '🤖'
  if (tool === 'Skill') return '🧩'
  return '●'
}

// Nombre que se muestra: para un agente, su tipo delante de la descripción.
export function toolLabel(tool: string, input: unknown, arg: string): string {
  const type =
    AGENT.has(tool) && input !== null && typeof input === 'object'
      ? (input as Record<string, unknown>).subagent_type
      : undefined
  const detail = typeof type === 'string' && type !== '' ? (arg === '' ? type : `${type}: ${arg}`) : arg
  return detail === '' ? tool : `${tool}(${detail})`
}
