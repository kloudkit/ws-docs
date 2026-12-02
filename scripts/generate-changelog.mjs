import fs from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const DATA_PATH = resolve('.vitepress/data/CHANGELOG.md')
const OUT_PATH = resolve('docs/partials/changelog.md')
const PLACEHOLDER = '*Pending first changelog sync from `workspace` CI.*\n'

export const render = raw => {
  const body = raw
    .replace(/^#\s+Changelog\s*\n+/, '')
    .trimStart()
    .replace(/^(#{2,}[ \t].*)$/gm, heading => heading.replace(/[ \t]*[\u2013\u2014][ \t]*/g, ' - '))

  return `${body.replace(/\s*$/, '')}\n`
}

const generate = () => {
  if (!fs.existsSync(DATA_PATH)) {
    fs.writeFileSync(OUT_PATH, PLACEHOLDER)
    console.log('✔ docs/partials/changelog.md updated (placeholder, data file missing)')
    return
  }

  fs.writeFileSync(OUT_PATH, render(fs.readFileSync(DATA_PATH, 'utf8')))
  console.log('✔ docs/partials/changelog.md updated')
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  generate()
}
