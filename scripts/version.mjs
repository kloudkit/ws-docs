import fs from 'node:fs'
import { resolve } from 'node:path'

const ROOT = process.cwd()

export const ARCHIVE = 'archive'

export const fromRoot = (...path) => resolve(ROOT, ...path)

export const isRelease = name => /^v\d+\.\d+\.\d+$/.test(name)

export const newestFirst = names =>
  names.filter(isRelease).sort((a, b) => b.localeCompare(a, 'en', { numeric: true }))

export const archived = () =>
  fs.existsSync(fromRoot(ARCHIVE)) ? newestFirst(fs.readdirSync(fromRoot(ARCHIVE))) : []

const release = () => JSON.parse(fs.readFileSync(fromRoot('stable/release.json'), 'utf8')).version

export const select = (name = 'next', archive = archived()) => {
  if (name === 'next') {
    return {
      name,
      base: '/next/',
      data: '.vitepress/data',
      docs: 'docs',
      label: 'next (unreleased)',
      outDir: '.vitepress/dist-next',
      release: release(),
    }
  }

  if (name === 'stable') {
    return {
      name,
      base: '/',
      data: 'stable/data',
      docs: 'stable/docs',
      label: `v${release()} (stable)`,
      outDir: '.vitepress/dist',
      release: release(),
    }
  }

  if (archive.includes(name)) {
    return {
      name,
      base: `/${name}/`,
      data: `${ARCHIVE}/${name}/data`,
      docs: `${ARCHIVE}/${name}/docs`,
      frozen: true,
      label: name,
      outDir: `.vitepress/dist-${name}`,
      release: name.slice(1),
    }
  }

  throw new Error(`DOCS_VERSION must be ${['next', 'stable', ...archive].join(', ')}, not "${name}"`)
}

export const all = () => ['next', 'stable', ...archived()].map(name => select(name))

export const version = select(process.env.DOCS_VERSION)
