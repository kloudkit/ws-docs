import fs from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const TARGETS = ['', '.html', '/index.html']

const baseOf = path => path.match(/^\/(?:next|v\d+\.\d+\.\d+)\//)?.[0] ?? '/'

const isFile = path => fs.statSync(path, { throwIfNoEntry: false })?.isFile() ?? false

export const check = root => {
  const errors = new Set()
  let checked = 0

  for (const file of fs.readdirSync(root, { recursive: true }).filter(name => name.endsWith('.html'))) {
    const base = baseOf(`/${file}`)
    const html = fs.readFileSync(join(root, file), 'utf8')

    for (const [, link] of html.matchAll(/\s(?:href|src)="(\/(?!\/)[^"#?]*)/g)) {
      checked++

      if (!TARGETS.some(suffix => isFile(join(root, decodeURI(link) + suffix)))) {
        errors.add(`${file}: ${link} does not exist`)
      } else if (link !== '/' && baseOf(link) !== base) {
        errors.add(`${file}: ${link} leaves ${base}`)
      }
    }
  }

  return { checked, errors: [...errors] }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { checked, errors } = check(resolve(process.argv[2]))

  for (const error of errors) {
    console.error(`✘ ${error}`)
  }

  if (errors.length || !checked) {
    process.exit(1)
  }

  console.log(`✔ ${checked} links resolve inside their own version`)
}
