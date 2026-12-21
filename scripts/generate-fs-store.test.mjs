import { test } from 'node:test'
import assert from 'node:assert/strict'
import { render } from './generate-fs-store.mjs'

const store = {
  'conda-forge': { gh: [], dotnet: ['10.0', '11.0'], bun: [] },
  kloudkit: {
    talosctl: { version: '1.14.8', bin: 'talosctl' },
    composer: { version: '2.11.4', noarch: true },
  },
}

test('lists upstream packages by name with the lines they keep', () => {
  const text = render(store)

  assert.ok(text.includes('| `dotnet` | `10.0`, `11.0` |'))
  assert.ok(text.indexOf('`bun`') < text.indexOf('`dotnet`'))
})

test('shows newest for an upstream package without lines', () => {
  assert.ok(render(store).includes('| `gh` | newest |'))
})

test('lists KloudKIT packages with their version', () => {
  const text = render(store)

  assert.ok(text.includes('## KloudKIT Packages'))
  assert.ok(text.includes('| `talosctl` | 1.14.8 |'))
  assert.ok(text.indexOf('`composer`') < text.indexOf('`talosctl`'))
})

test('renders empty tables for a store without entries', () => {
  const text = render({})

  assert.ok(text.includes('## Upstream Packages'))
  assert.ok(text.includes('## KloudKIT Packages'))
})
