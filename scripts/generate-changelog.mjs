import { hasData, readText, writePartial } from './lib.mjs'

const DATA = 'CHANGELOG.md'
const PLACEHOLDER = '*Pending first changelog sync from `workspace` CI.*\n'

export const render = raw => {
  const body = raw
    .replace(/^#\s+Changelog\s*\n+/, '')
    .trimStart()
    .replace(/^(#{2,}[ \t].*)$/gm, heading => heading.replace(/[ \t]*[\u2013\u2014][ \t]*/g, ' - '))

  return `${body.replace(/\s*$/, '')}\n`
}

export const generate = () => {
  if (!hasData(DATA)) {
    writePartial('changelog.md', PLACEHOLDER, 'placeholder, data file missing')
    return
  }

  writePartial('changelog.md', render(readText(DATA)))
}
