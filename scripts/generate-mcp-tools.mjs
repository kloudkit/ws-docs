import { cell, readData, released, writePartial } from './lib.mjs'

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

export const generate = () => {
  const { read, write } = render(readData('commands.yaml'))

  writePartial('mcp-read-tools.md', read)
  writePartial('mcp-write-tools.md', write)
}
