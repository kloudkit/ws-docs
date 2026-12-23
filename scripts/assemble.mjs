import fs from 'node:fs'
import { join, resolve } from 'node:path'
import { select } from './version.mjs'

const ROOT = resolve(import.meta.dirname, '..')
const SITE = resolve(ROOT, '.vitepress/site')

const versions = ['stable', 'next'].map(select)

fs.rmSync(SITE, { recursive: true, force: true })

for (const { base, outDir } of versions) {
  fs.cpSync(resolve(ROOT, outDir), join(SITE, base), { recursive: true })
}

fs.writeFileSync(
  join(SITE, 'versions.json'),
  `${JSON.stringify(versions.map(({ name, base }) => ({ label: name, path: base })))}\n`,
)
fs.writeFileSync(join(SITE, '_headers'), '/next/*\n  X-Robots-Tag: noindex\n')

console.log('✔ .vitepress/site assembled')
