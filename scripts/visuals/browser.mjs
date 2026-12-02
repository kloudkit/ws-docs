import { mkdirSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { renderDiagrams } from './lib/diagrams.mjs'
import { addCursor, editor } from './lib/editor.mjs'
import { record, resample } from './lib/frames.mjs'

const OUT = '/out'
const [mode, ...args] = process.argv.slice(2)

const shoot = async (browser, name) => {
  const scene = (await import(`./scenes/${name}.mjs`)).default
  const { width, height, scale = 1 } = scene.viewport
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, colorScheme: 'dark' })
  if (scene.play && scene.cursor !== false) await addCursor(context)

  const ed = editor(await context.newPage(), scene.viewport)
  await ed.signIn('http://localhost:8080/', process.env.WS_AUTH_PASSWORD ?? '')
  await scene.setup?.(ed)
  const clip = await scene.clip?.(ed)

  if (!scene.play) {
    await ed.away()
    await ed.page.screenshot({ path: `${OUT}/shot.png`, clip })
    console.log('captured one screenshot')
    return
  }

  const frames = await record(ed.page, clip, () => scene.play(ed))
  const kept = resample(frames, scene.fps ?? 10)
  mkdirSync(`${OUT}/frames`)
  kept.forEach((buf, i) => writeFileSync(`${OUT}/frames/f${String(i).padStart(4, '0')}.png`, buf))
  console.log(`captured ${frames.length} screenshots, kept ${kept.length} frames`)
}

const browser = await chromium.launch()

try {
  if (mode === 'diagrams') await renderDiagrams(browser, args, OUT)
  else await shoot(browser, args[0])
} finally {
  await browser.close()
}
