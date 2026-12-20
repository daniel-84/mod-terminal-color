import { expect, test } from 'claude-code/testing'
import { ROSAS, rosaIndex, rosaList } from './rosas'

test('rosaIndex acepta del 1 al 8 y nada más', async () => {
  expect(rosaIndex('1')).toBe(0)
  expect(rosaIndex(' 8 ')).toBe(7)
  for (const bad of ['', '0', '9', '2.5', 'rosa']) expect(rosaIndex(bad)).toBe(null)
})

test('la lista marca el tono elegido', async () => {
  const lines = rosaList(2).split('\n')
  expect(lines.length).toBe(ROSAS.length)
  expect(lines[2]?.startsWith('▸ 3. Chicle')).toBe(true)
})
