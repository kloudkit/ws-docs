import fs from 'node:fs'
import { join } from 'node:path'
import { all, fromRoot } from './version.mjs'

const SITE = fromRoot('.vitepress/site')
const [next, stable, ...archive] = all()

fs.rmSync(SITE, { recursive: true, force: true })

for (const { base, outDir } of [stable, next, ...archive]) {
  fs.cpSync(fromRoot(outDir), join(SITE, base), { recursive: true })
}

fs.writeFileSync(
  join(SITE, 'versions.json'),
  `${JSON.stringify([next, stable, ...archive].map(({ label, base }) => ({ label, path: base })))}\n`,
)
fs.writeFileSync(
  join(SITE, '_headers'),
  [next, ...archive].map(({ base }) => `${base}*\n  X-Robots-Tag: noindex\n`).join('\n'),
)

console.log('✔ .vitepress/site assembled')
