import fs from 'node:fs'
import { join } from 'node:path'
import { all, fromRoot } from './version.mjs'

const SITE = fromRoot('.vitepress/site')
const STARS = 'https://img.shields.io/github/stars/kloudkit.json'
const [next, stable, ...archive] = all()

const pagesOf = outDir =>
  fs.readdirSync(fromRoot(outDir), { recursive: true })
    .filter(file => file.endsWith('.html') && file !== '404.html')
    .map(file => file.replace(/(^|\/)index\.html$/, '$1').replace(/\.html$/, ''))
    .sort()

const fetchStars = async () => {
  try {
    const response = await fetch(STARS, { signal: AbortSignal.timeout(10_000) })
    const { value } = await response.json()

    return /^[\d.]+[kM]?$/.test(value) ? value : undefined
  } catch {
    return undefined
  }
}

const stars = await fetchStars()
const versions = [[next, stable], archive]
  .filter(group => group.length)
  .map(group => group.map(({ label, base, outDir }) => ({ label, path: base, pages: pagesOf(outDir) })))

fs.rmSync(SITE, { recursive: true, force: true })

for (const { base, outDir } of [stable, next, ...archive]) {
  fs.cpSync(fromRoot(outDir), join(SITE, base), { recursive: true })
}

fs.writeFileSync(join(SITE, 'site.json'), `${JSON.stringify({ stars, versions })}\n`)
fs.writeFileSync(
  join(SITE, '_headers'),
  [next, ...archive].map(({ base }) => `${base}*\n  X-Robots-Tag: noindex\n`).join('\n'),
)

console.log(`✔ .vitepress/site assembled${stars ? '' : ' (without the star count)'}`)
