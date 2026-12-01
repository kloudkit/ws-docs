import { test } from 'node:test'
import assert from 'node:assert/strict'
import { render } from './generate-mcp-tools.mjs'

const root = {
  commands: [
    {
      name: 'ws-cli show',
      since: '0.1.0',
      commands: [
        {
          name: 'ws-cli show env',
          since: '0.1.0',
          description: 'Resolve a setting by its dotted key. Prints its source.',
          mcp: { name: 'show_env', access: 'read' },
        },
        {
          name: 'ws-cli show pending',
          since: 'next',
          description: 'Not released yet.',
          mcp: { name: 'show_pending', access: 'read' },
        },
      ],
    },
    {
      name: 'ws-cli feature',
      since: '0.1.0',
      commands: [
        {
          name: 'ws-cli feature store',
          since: '0.1.0',
          description: 'List the artifacts | in the store.',
          mcp: { name: 'feature_store', access: 'read', when: ['features.store_url'] },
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

  assert.ok(read.includes('| `show` | `show_env` | Resolve a setting by its dotted key |'))
  assert.ok(read.indexOf('feature_store') < read.indexOf('show_env'))
})

test('puts write tools in their own table', () => {
  const { read, write } = render(root)

  assert.ok(write.includes('| `feature_open` | Open a feature |'))
  assert.ok(!read.includes('feature_open'))
})

test('names the variable a conditional tool needs and escapes pipes', () => {
  const { read } = render(root)

  assert.ok(read.includes('List the artifacts \\| in the store *(only with `WS_FEATURES_STORE_URL` set)*'))
})

test('skips unreleased commands and commands without a tool', () => {
  const { read, write } = render(root)

  assert.ok(!read.includes('show_pending'))
  assert.ok(!`${read}${write}`.includes('install'))
})
