export default {
  outputs: ['editor/port-forwarding/ports-view.png'],
  viewport: { width: 1280, height: 720, scale: 2 },
  env: { WS_SERVER_PROXY_ALLOW_PUBLIC: 'true', WS_SERVER_PROXY_DOMAIN: 'ws.example.com' },
  settings: {
    'remote.portsAttributes': { 3000: { label: 'Shortly API' }, 8000: { label: 'File server' } },
    'remote.otherPortsAttributes': { onAutoForward: 'ignore' },
  },

  async setup(ed) {
    await ed.open('main.py')
    await ed.hideSidebar()
    await ed.openTerminal(175)
    await ed.run('source .venv/bin/activate', 3500)
    await ed.run('python3 -m uvicorn app.main:app --port 3000 &>/dev/null &', 3500)
    await ed.run('python3 -m http.server 8000 &>/dev/null &', 3500)
    await ed.run('ws-cli port share 8000', 3500)
    await ed.command('Ports: Focus on Ports View')
    await ed.hold(3000)
    await ed.clearNotifications()
    await ed.focusEditor(30)

    for (const [index, dx] of [[1, -60], [2, 40], [3, 40]]) {
      const sash = ed.page.locator('.part.panel .monaco-table .monaco-sash.vertical').nth(index)
      const b = await sash.boundingBox()
      await ed.page.mouse.move(b.x + b.width / 2, b.y + 10)
      await ed.page.mouse.down()
      await ed.page.mouse.move(b.x + b.width / 2 + dx, b.y + 10, { steps: 10 })
      await ed.page.mouse.up()
      await ed.hold(500)
    }
  },

  async clip(ed) {
    const panel = await ed.box('.part.panel')
    const top = panel.y - 110
    return { x: 0, y: top, width: ed.viewport.width, height: ed.viewport.height - top }
  },
}
