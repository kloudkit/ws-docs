import fs from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { load } from 'js-yaml'

const cell = value =>
  (value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('|', '\\|')

const released = command => String(command.since ?? '') !== 'next'

const firstSentence = description =>
  (description ?? '').split('\n')[0].split(/\.(\s|$)/)[0]

const envBinding = key => `WS_${key.replaceAll('.', '_').toUpperCase()}`

const summary = command => {
  const text = cell(firstSentence(command.description))
  const when = command.mcp.when ?? []

  if (!when.length) {
    return text
  }

  const vars = when.map(key => `\`${envBinding(key)}\``).join(', ')

  return `${text} *(only with ${vars} set)*`
}

export const collect = root => {
  const tools = []

  const walk = (command, group) => {
    if (!released(command)) {
      return
    }

    if (command.mcp) {
      tools.push({ group, command })
    }

    for (const child of command.commands ?? []) {
      walk(child, group)
    }
  }

  for (const top of root.commands ?? []) {
    walk(top, top.name.split(' ').at(-1))
  }

  return tools.sort((a, b) => a.command.mcp.name.localeCompare(b.command.mcp.name))
}

export const render = root => {
  const tools = collect(root)
  const read = tools.filter(({ command }) => command.mcp.access !== 'write')
  const write = tools.filter(({ command }) => command.mcp.access === 'write')

  const readTable = [
    '| Group | Tool | Description |',
    '| --- | --- | --- |',
    ...read.map(({ group, command }) => `| \`${group}\` | \`${command.mcp.name}\` | ${summary(command)} |`),
  ]

  const writeTable = [
    '| Tool | Description |',
    '| --- | --- |',
    ...write.map(({ command }) => `| \`${command.mcp.name}\` | ${summary(command)} |`),
  ]

  return { read: `${readTable.join('\n')}\n`, write: `${writeTable.join('\n')}\n` }
}

const generate = () => {
  const root = load(
    fs.readFileSync(resolve('.vitepress/data/commands.yaml'), 'utf8')
  )
  const { read, write } = render(root)

  fs.writeFileSync(resolve('docs/partials/mcp-read-tools.md'), read)
  fs.writeFileSync(resolve('docs/partials/mcp-write-tools.md'), write)
  console.log('✔ docs/partials/mcp-read-tools.md and mcp-write-tools.md updated')
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  generate()
}
