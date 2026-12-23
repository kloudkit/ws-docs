import fs from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { readData } from './lib.mjs'
import { version } from './version.mjs'

const DOCS = resolve(import.meta.dirname, '..', version.docs)

export const slugify = text =>
  text
    .normalize('NFKD')
    .replace(/[\u0300-\u036F]/g, '')
    .replace(/[\u0000-\u001f]/g, '')
    .replace(/[\s~`!@#$%^&*()\-_+=[\]{}|\\;:"'“”‘’<>,.?/]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/^(\d)/, '_$1')
    .toLowerCase()

const headingText = text =>
  text
    .replace(/<[^>]*>/g, '')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')

export const headingIds = (markdown, include = () => '') => {
  const ids = new Set()
  const seen = new Map()
  let fence = null

  const lines = markdown
    .replace(/^---\n[\s\S]*?\n---\n/, '')
    .replace(/<!--\s*@include:\s*(\S+?)\s*-->/g, (_, path) => include(path))
    .split('\n')

  for (const line of lines) {
    const marker = line.match(/^\s*(`{3,}|~{3,})/)

    if (marker) {
      if (!fence) {
        fence = marker[1]
      } else if (marker[1].startsWith(fence)) {
        fence = null
      }

      continue
    }

    const heading = !fence && line.match(/^#{1,6}\s+(.*?)\s*#*\s*$/)

    if (!heading) {
      continue
    }

    const custom = heading[1].match(/\{#([^}\s]+)\}\s*$/)

    if (custom) {
      ids.add(custom[1])
      continue
    }

    const slug = slugify(headingText(heading[1]))
    const count = seen.get(slug) ?? 0

    seen.set(slug, count + 1)
    ids.add(count ? `${slug}-${count}` : slug)
  }

  return ids
}

export const pageFile = (page, exists = fs.existsSync) => {
  const base = resolve(DOCS, `.${page.replace(/\/$/, '/index')}`)

  return [`${base}.md`, resolve(base, 'index.md')].find(file => exists(file))
}

const readPage = file =>
  headingIds(fs.readFileSync(file, 'utf8'), path => {
    const included = resolve(dirname(file), path)

    return fs.existsSync(included) ? fs.readFileSync(included, 'utf8') : ''
  })

export const check = (envs, { find = pageFile, ids = readPage } = {}) => {
  const errors = []
  const cache = new Map()

  for (const group of Object.values(envs)) {
    for (const property of Object.values(group.properties ?? {})) {
      if (!property.reference) {
        continue
      }

      const [page, anchor] = property.reference.split('#')
      const file = find(page)

      if (!file) {
        errors.push(`${property.env}: ${property.reference} has no page`)
        continue
      }

      if (!anchor) {
        continue
      }

      if (!cache.has(file)) {
        cache.set(file, ids(file))
      }

      if (!cache.get(file).has(anchor)) {
        errors.push(`${property.env}: ${property.reference} has no matching heading`)
      }
    }
  }

  return errors
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const errors = check(readData('env.json').envs)

  for (const error of errors) {
    console.error(`✘ ${error}`)
  }

  if (errors.length) {
    process.exit(1)
  }

  console.log('✔ every env reference anchor has a heading')
}
