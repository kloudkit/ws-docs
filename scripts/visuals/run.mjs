import { execFileSync, spawnSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { existsSync, globSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, extname, join, resolve } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { parseArgs } from 'node:util'

const HERE = import.meta.dirname
const REPO = resolve(HERE, '../..')
const PUBLIC = join(REPO, 'docs/public')
const LIMIT_KB = 300
const TOOLS_IMAGE = 'ws-docs-visuals-tools'
const WORKSPACE = `ws-docs-visuals-${process.pid}`
const USER = `${process.getuid()}:${process.getgid()}`

const SETTINGS = {
  'chat.commandCenter.enabled': false,
  'python.terminal.activateEnvironment': false,
  'python.defaultInterpreterPath': '/workspace/.venv/bin/python',
  'terminal.integrated.gpuAcceleration': 'off',
  'files.exclude': { '**/.pytest_cache': true, '**/__pycache__': true },
}

const PROJECT_SHELL = [
  'uv sync -q',
  'git init -q -b main',
  'git add -A',
  "git -c user.name=dev -c user.email=dev@example.com commit -q -m 'Add the Shortly API'",
  "echo '# TODO: rate-limit POST /links' >> app/settings.py",
]

const { values: opts, positionals: names } = parseArgs({
  allowPositionals: true,
  options: {
    image: { type: 'string', default: 'ghcr.io/kloudkit/workspace:latest' },
    'ws-cli': { type: 'string' },
  },
})

if (!names.length) {
  const scenes = globSync('*.mjs', { cwd: join(HERE, 'scenes') }).map(file => basename(file, '.mjs'))
  console.error('usage: pnpm visuals <scene|diagrams>... [--image <ref>] [--ws-cli <binary>]')
  console.error(`scenes: ${scenes.join(', ')}`)
  process.exit(2)
}

if (opts['ws-cli'] && !existsSync(opts['ws-cli'])) {
  console.error(`no ws-cli binary at ${opts['ws-cli']}`)
  process.exit(2)
}

const docker = (args, { capture = false, input } = {}) =>
  execFileSync('docker', args, {
    encoding: 'utf8',
    input,
    stdio: [input === undefined ? 'ignore' : 'pipe', capture ? 'pipe' : 'inherit', 'inherit'],
  })

const browserImage = () => {
  const manifest = join(REPO, 'node_modules/playwright/package.json')
  if (!existsSync(manifest)) throw new Error('playwright is not installed: run pnpm install')
  return `mcr.microsoft.com/playwright:v${JSON.parse(readFileSync(manifest, 'utf8')).version}-noble`
}

const optimizePng = (source, target) =>
  `pngquant --force --strip --speed 1 256 --output ${target} ${source}\noxipng -q -o max --strip safe ${target}`

const encoder = (scene, output) => {
  const fps = scene.fps ?? 10
  const target = `/public/${output}`
  const video = `ffmpeg -loglevel error -y -framerate ${fps} -i /w/frames/f%04d.png -vf 'crop=trunc(iw/2)*2:trunc(ih/2)*2' -pix_fmt yuv420p`
  switch (extname(output)) {
    case '.png':
      return optimizePng('/w/shot.png', target)
    case '.gif':
      return `gifski --quiet --fps ${fps} --quality ${scene.gif?.quality ?? 90} --width ${scene.gif?.width ?? scene.viewport.width} -o ${target} /w/frames/*.png`
    case '.webm':
      return `${video} -c:v libvpx-vp9 -crf 34 -b:v 0 -row-mt 1 ${target}`
    case '.mp4':
      return `${video} -c:v libx264 -crf 26 -preset veryslow -tune animation -movflags +faststart ${target}`
    default:
      throw new Error(`no encoder for ${output}`)
  }
}

const removeWorkspace = () => spawnSync('docker', ['rm', '-f', WORKSPACE], { stdio: 'ignore' })

const wsCliMount = () => {
  if (!opts['ws-cli']) return []
  const path = docker(['run', '--rm', '--entrypoint', 'sh', opts.image, '-c', 'command -v ws-cli'], { capture: true }).trim()
  return ['-v', `${resolve(opts['ws-cli'])}:${path}:ro`]
}

const startWorkspace = async scene => {
  const env = Object.entries(scene.env ?? {}).flatMap(([key, value]) => ['-e', `${key}=${value}`])

  docker([
    'run', '-d', '--rm', '--name', WORKSPACE, '--hostname', 'shortly-dev',
    '-e', 'WS_AUTH_PASSWORD',
    '-e', `WS_EDITOR_SETTINGS_MERGE=${JSON.stringify({ ...SETTINGS, ...scene.settings })}`,
    ...env, ...wsCliMount(), opts.image,
  ], { capture: true })

  for (let attempt = 1; ; attempt++) {
    const probe = spawnSync('docker', ['exec', WORKSPACE, 'curl', '-s', '-o', '/dev/null', '-w', '%{http_code}', 'localhost:8080/'], { encoding: 'utf8' })
    if (/^(200|302|303)$/.test(probe.stdout)) break
    if (attempt === 60) throw new Error('the workspace did not come up within 2 minutes')
    await sleep(2000)
  }

  docker(['cp', `${join(HERE, 'fixture')}/.`, `${WORKSPACE}:/workspace`], { capture: true })
  docker(['exec', '-u', 'root', WORKSPACE, 'chown', '-R', 'kloud:kloud', '/workspace'])
  docker(['exec', '-u', 'kloud', '-w', '/workspace', WORKSPACE, 'bash', '-lc', [...PROJECT_SHELL, ...(scene.shell ?? [])].join(' && ')])
}

const runBrowser = (dir, network, ...args) =>
  docker([
    'run', '--rm', '--ipc=host', ...network, '-u', USER, '-e', 'HOME=/tmp', '-e', 'WS_AUTH_PASSWORD',
    '-v', `${REPO}:/repo:ro`, '-v', `${dir}:/out`, '-w', '/repo/scripts/visuals',
    browserImage(), 'node', 'browser.mjs', ...args,
  ])

const encode = (dir, outputs, commands) => {
  for (const output of outputs) mkdirSync(dirname(join(PUBLIC, output)), { recursive: true })
  docker(['build', '-q', '-t', TOOLS_IMAGE, '-'], { capture: true, input: readFileSync(join(HERE, 'tools.dockerfile'), 'utf8') })
  docker(['run', '--rm', '-u', USER, '-v', `${dir}:/w:ro`, '-v', `${PUBLIC}:/public`, TOOLS_IMAGE, 'sh', '-ec', commands.join('\n')])

  for (const output of outputs) {
    const kb = Math.round(statSync(join(PUBLIC, output)).size / 1024)
    console.log(`wrote docs/public/${output} (${kb} KB)${kb > LIMIT_KB ? `, over the ${LIMIT_KB} KB limit` : ''}`)
  }
}

const shootScene = async (dir, name) => {
  const scene = (await import(join(HERE, 'scenes', `${name}.mjs`))).default
  const commands = scene.outputs.map(output => encoder(scene, output))

  try {
    await startWorkspace(scene)
    runBrowser(dir, ['--network', `container:${WORKSPACE}`], 'scene', name)
  } finally {
    removeWorkspace()
  }

  encode(dir, scene.outputs, commands)
}

const renderDiagrams = dir => {
  const sources = globSync('**/*.excalidraw', { cwd: PUBLIC })
  const outputs = sources.map(source => source.replace(/\.excalidraw$/, '.png'))

  runBrowser(dir, [], 'diagrams', ...sources.map(source => `/repo/docs/public/${source}`))
  encode(dir, outputs, outputs.map((output, i) => optimizePng(`/w/${i}.png`, `/public/${output}`)))
}

const work = mkdtempSync(join(tmpdir(), 'ws-docs-visuals-'))
const cleanup = () => {
  removeWorkspace()
  rmSync(work, { recursive: true, force: true })
}

process.on('SIGINT', () => {
  cleanup()
  process.exit(130)
})

process.env.WS_AUTH_PASSWORD = randomBytes(18).toString('base64url')

try {
  for (const name of names) {
    const dir = join(work, name)
    mkdirSync(dir)
    if (name === 'diagrams') renderDiagrams(dir)
    else await shootScene(dir, name)
  }
} finally {
  cleanup()
}
