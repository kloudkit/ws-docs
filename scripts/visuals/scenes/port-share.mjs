export default {
  outputs: ['editor/port-forwarding/port-share.gif'],
  viewport: { width: 796, height: 680 },
  fps: 12,
  gif: { width: 740 },
  cursor: false,
  env: { WS_SERVER_PROXY_ALLOW_PUBLIC: 'true', WS_SERVER_PROXY_DOMAIN: 'ws.example.com' },
  settings: { 'remote.otherPortsAttributes': { onAutoForward: 'silent' } },

  async setup(ed) {
    await ed.open('main.py')
    await ed.hideSidebar()
    await ed.openTerminal(340)
    await ed.run('python3 -m http.server 8000 &>/dev/null &', 2500)
    await ed.run('clear', 2500)
    await ed.clearNotifications()
    await ed.focusTerminal()
    await ed.rest()
    await ed.hold(1500)
  },

  clip: ed => ed.box('.part.panel', { width: 740, height: 300 }),

  async play(ed) {
    await ed.hold(800)
    await ed.type('ws-cli port share 8000', 40)
    await ed.hold(350)
    await ed.press('Enter', 4200)
    await ed.press('Control+C', 5000)
  },
}
