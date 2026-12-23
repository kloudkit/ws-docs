import { resolve } from 'node:path'

const VERSIONS = {
  next: {
    base: '/next/',
    data: '.vitepress/data',
    docs: 'docs',
    outDir: '.vitepress/dist-next',
  },
  stable: {
    base: '/',
    data: 'stable/data',
    docs: 'stable/docs',
    outDir: '.vitepress/dist',
  },
}

export const select = (name = 'next') => {
  if (!Object.hasOwn(VERSIONS, name)) {
    throw new Error(`DOCS_VERSION must be ${Object.keys(VERSIONS).join(' or ')}, not "${name}"`)
  }

  return { name, ...VERSIONS[name] }
}

export const version = select(process.env.DOCS_VERSION)

export const fromRoot = (...path) => resolve(process.cwd(), ...path)
