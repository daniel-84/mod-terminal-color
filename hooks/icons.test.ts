import { expect, test } from 'claude-code/testing'
import { toolIcon, toolLabel } from './icons'

test('agentes y skills llevan emoji; el resto, el punto', async () => {
  expect(toolIcon('Agent')).toBe('🤖')
  expect(toolIcon('Task')).toBe('🤖')
  expect(toolIcon('Skill')).toBe('🧩')
  expect(toolIcon('Bash')).toBe('●')
})

test('la etiqueta del agente muestra su tipo', async () => {
  expect(toolLabel('Agent', { subagent_type: 'revisor', description: 'Revisar' }, 'Revisar')).toBe('Agent(revisor: Revisar)')
  expect(toolLabel('Agent', {}, 'Revisar')).toBe('Agent(Revisar)')
  expect(toolLabel('Skill', { skill: 'verificar' }, 'verificar')).toBe('Skill(verificar)')
  expect(toolLabel('Bash', {}, '')).toBe('Bash')
})
