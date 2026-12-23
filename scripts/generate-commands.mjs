import { cell, escapeHtml, escapePipes, readData, writePartial } from './lib.mjs'

const flag = ({ name, shorthand }) =>
  shorthand ? `--${name}, -${shorthand}` : `--${name}`

const blockquote = description =>
  escapeHtml(description)
    .split('\n')
    .map(line => (line === '' ? '>' : `> ${line}`))
    .join('\n')

const optionsTable = options => {
  const rows = ['| Flag | Description | Default |', '| --- | --- | --- |']

  for (const option of options) {
    const value = option.default ? `\`${escapePipes(option.default)}\`` : ''

    rows.push(`| \`${flag(option)}\` | ${cell(option.usage)} | ${value} |`)
  }

  return rows.join('\n')
}

const guideBlock = guide => {
  const text = guide
    .split(/(^```[\s\S]*?^```$)/m)
    .map((part, index) => (index % 2 ? part : part.replace(/^#+ (.+)$/gm, '**$1**')))
    .join('')

  return ['::: details Guide', '', text.trim(), '', ':::'].join('\n')
}

const outputBlock = output =>
  ['::: code-group', '```text [Output]', output.trimEnd(), '```', ':::'].join('\n')

export const section = command => {
  const badges = []

  if (command.aliases?.length) {
    badges.push(`<Badge type="info" text="alias: ${command.aliases.join(', ')}" />`)
  }

  if (command.since) {
    badges.push(`<Badge type="tip" text="v${command.since}" />`)
  }

  if (command.deprecated) {
    badges.push(`<Badge type="warning" text="deprecated v${command.deprecated}" />`)
  }

  const title = [`\`${command.name}\``, ...badges].join(' ')
  const lines = [`### ${title}`, '']

  if (command.description) {
    lines.push(blockquote(command.description), '')
  }

  if (command.usage) {
    lines.push(`\`${command.usage}\``, '')
  }

  if (command.options?.length) {
    lines.push(optionsTable(command.options), '')
  }

  if (command.example) {
    lines.push('```sh', command.example, '```', '')
  }

  if (command.output) {
    lines.push(outputBlock(command.output), '')
  }

  if (command.guide) {
    lines.push(guideBlock(command.guide), '')
  }

  return lines.join('\n').trimEnd()
}

export const render = root => {
  const sections = []

  const walk = command => {
    sections.push(section(command))

    for (const child of command.commands ?? []) {
      walk(child)
    }
  }

  for (const group of root.commands ?? []) {
    walk(group)
  }

  return `${sections.join('\n\n---\n\n')}\n`
}

export const generate = () => {
  writePartial('commands.md', render(readData('commands.yaml')))
}
