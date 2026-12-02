export const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

const CURSOR_SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24">'
  + '<path d="M4 2l14 10.5-6.2 1.1 3.9 7.6-2.9 1.5-3.9-7.7L4 19.6z" fill="#f2f4f8" stroke="#232634"'
  + ' stroke-width="1.4" stroke-linejoin="round"/></svg>'

const escapeRegExp = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const exactly = text => new RegExp(`^${escapeRegExp(text)}$`)

export const addCursor = context =>
  context.addInitScript(svg => {
    const add = () => {
      const cursor = document.createElement('div')
      cursor.innerHTML = svg
      cursor.style.cssText = 'position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;'
        + 'transform:translate(-100px,-100px);filter:drop-shadow(0 1px 2px rgba(0,0,0,.45))'
      document.body.appendChild(cursor)
      document.addEventListener('mousemove', e => {
        cursor.style.transform = `translate(${e.clientX - 3}px,${e.clientY - 2}px)`
      }, true)
    }

    if (document.body) add()
    else document.addEventListener('DOMContentLoaded', add)
  }, CURSOR_SVG)

export const editor = (page, viewport) => {
  const home = { x: viewport.width - 60, y: viewport.height - 120 }
  let mouse = { ...home }

  const ed = {
    page,
    viewport,
    hold: sleep,

    async signIn(url, password) {
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 })
      if (await page.locator('#password').count()) {
        await page.fill('#password', password)
        await page.click('button.submit')
      }
      await page.waitForSelector('.explorer-folders-view .monaco-list-row', { timeout: 90000 })
      await sleep(10000)
    },

    async command(name) {
      await page.keyboard.press('F1')
      await sleep(700)
      await page.keyboard.type(name, { delay: 10 })
      await sleep(900)
      await page.keyboard.press('Enter')
      await sleep(1000)
    },

    async open(file) {
      await page.keyboard.press('Control+KeyP')
      await sleep(700)
      await page.keyboard.type(file, { delay: 15 })
      await sleep(1500)
      await page.keyboard.press('Enter')
      await sleep(1500)
    },

    async expand(folder) {
      const row = page.locator('.explorer-folders-view .monaco-list-row[aria-expanded="false"]', { hasText: exactly(folder) })
      if (await row.count()) {
        await row.first().click()
        await sleep(600)
      }
    },

    async section(title, grow = 0) {
      const header = page.locator('.sidebar .pane-header', { hasText: title }).first()
      if ((await header.getAttribute('aria-expanded')) !== 'false') return
      await header.click()
      await sleep(1200)
      if (!grow) return
      const b = await header.boundingBox()
      await page.mouse.move(b.x + b.width / 2, b.y)
      await page.mouse.down()
      await page.mouse.move(b.x + b.width / 2, b.y - grow, { steps: 10 })
      await page.mouse.up()
      await sleep(600)
    },

    async hideSidebar() {
      await ed.command('View: Toggle Primary Side Bar Visibility')
    },

    async openTerminal(height) {
      await ed.command('View: Toggle Terminal')
      await page.waitForSelector('.xterm', { timeout: 30000 })
      await sleep(4000)
      if (height) await ed.panelHeight(height)
    },

    async toggleTerminal() {
      await page.keyboard.press('Control+Backquote')
      await sleep(300)
    },

    async panelHeight(height) {
      const b = await page.locator('.part.panel').boundingBox()
      await page.mouse.move(b.x + b.width / 2, b.y - 1)
      await page.mouse.down()
      await page.mouse.move(b.x + b.width / 2, viewport.height - height, { steps: 12 })
      await page.mouse.up()
      await sleep(800)
    },

    async run(command, wait = 3000) {
      await page.keyboard.type(command, { delay: 25 })
      await page.keyboard.press('Enter')
      await sleep(wait)
    },

    async type(text, delay = 75) {
      await page.keyboard.type(text, { delay })
    },

    async press(key, wait = 0) {
      await page.keyboard.press(key)
      await sleep(wait)
    },

    async clearNotifications() {
      await ed.command('Notifications: Clear All Notifications')
    },

    async focusEditor(line) {
      await page.locator('.editor-instance .view-lines').first().click({ position: { x: 300, y: 200 } })
      await sleep(300)
      if (!line) return
      await page.keyboard.press('Control+KeyG')
      await sleep(500)
      await page.keyboard.type(String(line))
      await page.keyboard.press('Enter')
      await sleep(500)
    },

    async focusTerminal() {
      await page.locator('.xterm').first().click()
      await sleep(300)
    },

    tab(name) {
      return page.locator('.tabs-container .tab', { hasText: name }).first()
    },

    row(name) {
      return page.locator('.explorer-folders-view .monaco-list-row', { hasText: exactly(name) }).first()
    },

    async box(selector, size = {}) {
      const b = await page.locator(selector).first().boundingBox()
      return {
        x: Math.round(b.x),
        y: Math.ceil(b.y),
        width: size.width ?? Math.round(b.width),
        height: size.height ?? Math.round(b.height),
      }
    },

    async glide(x, y, ms = 650) {
      const steps = Math.max(8, Math.round(ms / 30))
      const from = { ...mouse }
      for (let i = 1; i <= steps; i++) {
        const t = i / steps
        const e = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2
        await page.mouse.move(from.x + (x - from.x) * e, from.y + (y - from.y) * e)
        await sleep(ms / steps)
      }
      mouse = { x, y }
    },

    async hover(locator, ms = 700) {
      const b = await locator.boundingBox()
      await ed.glide(Math.round(b.x + b.width / 2), Math.round(b.y + b.height / 2), ms)
    },

    async click(locator, ms = 700) {
      const b = await locator.boundingBox()
      await ed.glide(Math.round(b.x + Math.min(b.width / 2, 40)), Math.round(b.y + b.height / 2), ms)
      await sleep(150)
      await page.mouse.down()
      await sleep(80)
      await page.mouse.up()
    },

    async rest(ms = 600) {
      await ed.glide(home.x, home.y, ms)
    },

    async away() {
      mouse = { x: viewport.width - 3, y: Math.round(viewport.height * 0.3) }
      await page.mouse.move(mouse.x, mouse.y)
      await sleep(1500)
    },
  }

  return ed
}
