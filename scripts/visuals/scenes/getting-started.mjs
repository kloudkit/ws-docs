export default {
  outputs: ['home/editor.png'],
  viewport: { width: 1600, height: 1000, scale: 2 },

  async setup(ed) {
    await ed.open('models.py')
    await ed.open('main.py')
    await ed.expand('tests')
    await ed.section('Outline', 110)
    await ed.openTerminal(250)
    await ed.run('uv run pytest -q', 5000)
    await ed.clearNotifications()
    await ed.focusEditor(33)
    await ed.focusTerminal()
  },
}
