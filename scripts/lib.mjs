import fs from 'node:fs'
import { resolve } from 'node:path'
import { load } from 'js-yaml'

const ROOT = resolve(import.meta.dirname, '..')
const dataPath = name => resolve(ROOT, '.vitepress/data', name)

export const hasData = name => fs.existsSync(dataPath(name))

export const readText = name => fs.readFileSync(dataPath(name), 'utf8')

export const readData = name => {
  const text = readText(name)

  return name.endsWith('.json') ? JSON.parse(text) : load(text)
}

export const writePartial = (name, text, note) => {
  fs.writeFileSync(resolve(ROOT, 'docs/partials', name), text)
  console.log(`✔ docs/partials/${name} updated${note ? ` (${note})` : ''}`)
}

export const escapeHtml = value =>
  (value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')

export const escapePipes = value => String(value ?? '').replaceAll('|', '\\|')

export const cell = value => escapePipes(escapeHtml(value))

export const released = command => String(command.since ?? '') !== 'next'

export const byName = (a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' })
