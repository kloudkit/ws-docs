import { escapeHtml, escapePipes, readData, writePartial } from './lib.mjs'

const cell = text =>
  escapePipes(
    text
      .trim()
      .replace(/\s+/g, ' ')
      .split(/(`[^`]*`)/)
      .map((part, index) => (index % 2 ? part : escapeHtml(part)))
      .join(''),
  )

const replacement = (use, message) => {
  if (use) {
    const anchor = use
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')

    return `[\`${use}\`](#${anchor})`
  }

  return message ? `*${cell(message)}*` : 'None'
}

export const render = deprecated => {
  const rows = Object.keys(deprecated)
    .sort()
    .map(env => {
      const { use, since, removed, message } = deprecated[env]

      return `| ~~*\`${env}\`*~~ | ${replacement(use, message)} | *v${since}* | *v${removed}* |`
    })

  return [
    '| Name | Replacement | Since | Removal |',
    '| --- | --- | :---: | :---: |',
    ...rows,
  ].join('\n')
}

export const generate = () => {
  writePartial('deprecated-variables.md', render(readData('env.json').deprecated))
}
