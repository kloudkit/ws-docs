import fs from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const TARGETS = ['', '.html', '/index.html']

const baseOf = path => path.match(/^\/(?:next|v\d+\.\d+\.\d+)\//)?.[0] ?? '/'

const isFile = path => fs.statSync(path, { throwIfNoEntry: false })?.isFile() ?? false

export const check = root => {
  const errors = new Set()
  const pages = new Map()
  let checked = 0

  const idsOf = page => {
    if (!pages.has(page)) {
      const html = fs.readFileSync(page, 'utf8')

      pages.set(page, new Set([...html.matchAll(/\sid="([^"]+)"/g)].map(([, id]) => id)))
    }

    return pages.get(page)
  }

  for (const file of fs.readdirSync(root, { recursive: true }).filter(name => name.endsWith('.html'))) {
    const base = baseOf(`/${file}`)
    const html = fs.readFileSync(join(root, file), 'utf8')

    for (const [, link, anchor] of html.matchAll(/\s(?:href|src)="(?=[/#])(?!\/\/)([^"#?]*)[^"#]*#?([^"]*)"/g)) {
      checked++

      const target = link
        ? TARGETS.map(suffix => join(root, decodeURI(link) + suffix)).find(isFile)
        : join(root, file)

      if (!target) {
        errors.add(`${file}: ${link} does not exist`)
      } else if (link && link !== '/' && baseOf(link) !== base) {
        errors.add(`${file}: ${link} leaves ${base}`)
      } else if (anchor && !idsOf(target).has(decodeURIComponent(anchor))) {
        errors.add(`${file}: ${link}#${anchor} has no matching section`)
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
