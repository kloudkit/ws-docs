export default {
  outputs: ['home/editor.webm', 'home/editor.mp4'],
  viewport: { width: 1280, height: 800 },
  fps: 10,

  async setup(ed) {
    await ed.open('models.py')
    await ed.open('main.py')
    await ed.expand('tests')
    await ed.clearNotifications()
    await ed.focusEditor()
    await ed.rest()
    await ed.hold(1500)
  },

  async play(ed) {
    await ed.hold(1600)
    await ed.click(ed.tab('models.py'))
    await ed.hold(1500)
    await ed.click(ed.row('test_api.py'), 750)
    await ed.hold(1700)
    await ed.click(ed.tab('main.py'))
    await ed.hold(1000)
    await ed.rest(500)
    await ed.toggleTerminal()
    await ed.page.waitForSelector('.xterm', { timeout: 30000 })
    await ed.hold(1800)
    await ed.type('uv run pytest -q')
    await ed.hold(400)
    await ed.press('Enter', 4200)
    await ed.toggleTerminal()
    await ed.hold(700)
    await ed.hover(ed.tab('test_api.py'))
    await ed.hold(250)
    await ed.click(ed.tab('test_api.py').locator('.tab-actions .action-label'), 250)
    await ed.hold(500)
    await ed.rest(700)
    await ed.hold(1200)
  },
}
