import { test } from 'node:test'
import assert from 'node:assert/strict'
import { render } from './generate-mcp-tools.mjs'

const root = {
  commands: [
    {
      name: 'ws-cli config',
      since: '0.1.0',
      commands: [
        {
          name: 'ws-cli config show',
          since: '0.1.0',
          description: 'Resolve a setting by its dotted key. Prints its source.',
          mcp: { name: 'config_show', access: 'read' },
        },
      ],
    },
    {
      name: 'ws-cli feature',
      since: '0.1.0',
      commands: [
        {
          name: 'ws-cli feature stores',
          since: '0.1.0',
          description: 'List the artifacts | in the store.',
          mcp: { name: 'feature_stores', access: 'read', when: ['features.stores'] },
        },
        {
          name: 'ws-cli feature open',
          since: '0.1.0',
          description: 'Open a feature.',
          mcp: { name: 'feature_open', access: 'write' },
        },
        { name: 'ws-cli feature install', since: '0.1.0', description: 'No tool.' },
      ],
    },
  ],
}

test('lists read tools by name with their group and first sentence', () => {
  const { read } = render(root)

  assert.ok(read.includes('| `config` | `config_show` | Resolve a setting by its dotted key |'))
  assert.ok(read.indexOf('config_show') < read.indexOf('feature_stores'))
})

test('puts write tools in their own table', () => {
  const { read, write } = render(root)

  assert.ok(write.includes('| `feature_open` | Open a feature |'))
  assert.ok(!read.includes('feature_open'))
})

test('names the variable a conditional tool needs and escapes pipes', () => {
  const { read } = render(root)

  assert.ok(read.includes('List the artifacts \\| in the store *(only with `WS_FEATURES_STORES` set)*'))
})

test('skips commands without a tool', () => {
  const { read, write } = render(root)

  assert.ok(!`${read}${write}`.includes('install'))
})
