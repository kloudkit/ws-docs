import fs from 'node:fs'
import { join, resolve } from 'node:path'
import { select } from './version.mjs'

const ROOT = resolve(import.meta.dirname, '..')
const SITE = resolve(ROOT, '.vitepress/site')

const { version: release } = JSON.parse(fs.readFileSync(resolve(ROOT, 'stable/release.json'), 'utf8'))

const versions = [
  { label: `v${release} (stable)`, ...select('stable') },
  { label: 'next (unreleased)', ...select('next') },
]

fs.rmSync(SITE, { recursive: true, force: true })

for (const { base, outDir } of versions) {
  fs.cpSync(resolve(ROOT, outDir), join(SITE, base), { recursive: true })
}

fs.writeFileSync(
  join(SITE, 'versions.json'),
  `${JSON.stringify(versions.map(({ label, base }) => ({ label, path: base })))}\n`,
)
fs.writeFileSync(join(SITE, '_headers'), '/next/*\n  X-Robots-Tag: noindex\n')

console.log('✔ .vitepress/site assembled')
