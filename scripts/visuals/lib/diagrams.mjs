import { readFileSync, writeFileSync } from 'node:fs'

const EXCALIDRAW = '0.17.6'
const UNPKG = 'https://unpkg.com'
const ASSETS = `${UNPKG}/@excalidraw/excalidraw@${EXCALIDRAW}/dist/excalidraw-assets`

const PAGE = `<!doctype html><meta charset="utf-8">
<style>
@font-face { font-family: Virgil; src: url(${ASSETS}/Virgil.woff2); }
@font-face { font-family: Cascadia; src: url(${ASSETS}/Cascadia.woff2); }
</style>
<script src="${UNPKG}/react@18.3.1/umd/react.production.min.js"></script>
<script src="${UNPKG}/react-dom@18.3.1/umd/react-dom.production.min.js"></script>
<script src="${UNPKG}/@excalidraw/excalidraw@${EXCALIDRAW}/dist/excalidraw.production.min.js"></script>
<body></body>`

const exportPng = async json => {
  await document.fonts.load('20px Virgil')
  await document.fonts.load('14px Cascadia')
  const lib = window.ExcalidrawLib
  const scene = JSON.parse(json)
  const blob = await lib.exportToBlob({
    elements: lib.restoreElements(scene.elements, null),
    appState: { viewBackgroundColor: '#ffffff', exportBackground: false, exportWithDarkMode: false },
    files: scene.files ?? {},
    exportPadding: 10,
    mimeType: 'image/png',
    getDimensions: (width, height) => ({ width: width * 2, height: height * 2, scale: 2 }),
  })
  const bytes = new Uint8Array(await blob.arrayBuffer())
  return Array.from(bytes, byte => String.fromCharCode(byte)).join('')
}

export const renderDiagrams = async (browser, sources, out) => {
  const page = await browser.newPage()
  await page.setContent(PAGE, { waitUntil: 'networkidle', timeout: 60000 })
  await page.waitForFunction(() => !!window.ExcalidrawLib, null, { timeout: 60000 })

  for (const [i, source] of sources.entries()) {
    const png = await page.evaluate(exportPng, readFileSync(source, 'utf8'))
    writeFileSync(`${out}/${i}.png`, Buffer.from(png, 'latin1'))
    console.log('rendered', source)
  }
}
