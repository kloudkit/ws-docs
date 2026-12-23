import { test } from 'node:test'
import assert from 'node:assert/strict'
import { render, section } from './generate-commands.mjs'

test('renders the example as a fenced sh block after the options table', () => {
  const output = section({
    name: 'ws-cli demo',
    description: 'A demo command.',
    options: [{ name: 'flag', usage: 'A flag' }],
    example: '# do a thing\nws demo --flag',
  })

  const optionsIndex = output.indexOf('| Flag | Description | Default |')
  const fenceIndex = output.indexOf('```sh')

  assert.ok(fenceIndex > optionsIndex)
  assert.ok(output.includes('```sh\n# do a thing\nws demo --flag\n```'))
})

test('omits the fence when the command has no example', () => {
  const output = section({
    name: 'ws-cli bare',
    description: 'No example here.',
  })

  assert.ok(!output.includes('```'))
})

test('shows the sample output with its indentation after the example', () => {
  const output = section({
    name: 'ws-cli demo',
    example: 'ws demo',
    output: '  Title ──── 1\n\n  • item\n',
  })

  assert.ok(output.endsWith('```sh\nws demo\n```\n\n::: code-group\n```text [Output]\n  Title ──── 1\n\n  • item\n```\n:::'))
})

test('keeps the guide headings out of the page outline and leaves code alone', () => {
  const output = section({
    name: 'ws-cli demo',
    guide: '## Keys\n\nText.\n\n```sh\n## a comment\nws demo\n```\n\n## Exit codes\n\nMore.\n',
  })

  assert.ok(output.endsWith(
    '::: details Guide\n\n**Keys**\n\nText.\n\n```sh\n## a comment\nws demo\n```\n\n**Exit codes**\n\nMore.\n\n:::',
  ))
})
