import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import { basename, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { load } from 'js-yaml'

const ROOT = resolve(import.meta.dirname, '..')
const RAW = 'https://raw.githubusercontent.com/kloudkit/ws-meta'
const DATA = '.vitepress/data'
const RELEASE = `${DATA}/stable/release.json`
const SIDEBAR = `${DATA}/stable/sidebar.ts`
const COMMANDS = 'commands.yaml'
const STORE = 'shared/ws-feature-store/'
const USAGE = 'usage: pnpm docs:release <X.Y.Z> [--data-only] [--drop-stable-fixes] [--commands tag|next]'

const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' })

export const parse = argv => {
  const { positionals, values } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      commands: { type: 'string' },
      'data-only': { type: 'boolean', default: false },
      'drop-stable-fixes': { type: 'boolean', default: false },
    },
  })
  const version = positionals[0]?.replace(/^v/, '')

  if (positionals.length !== 1 || !/^\d+\.\d+\.\d+$/.test(version)) {
    throw new Error(USAGE)
  }

  if (values.commands && !['tag', 'next'].includes(values.commands)) {
    throw new Error(USAGE)
  }

  return { version, ...values }
}

export const dataFiles = distribution =>
  Object.entries(distribution)
    .filter(([source]) => !source.startsWith(STORE))
    .flatMap(([source, targets]) =>
      targets
        .filter(({ repo, path }) => repo === 'ws-docs' && path.startsWith(`${DATA}/`))
        .map(({ path }) => ({ source, name: basename(path) })))

export const stableOnly = commits =>
  commits.filter(({ files }) =>
    !files.includes(RELEASE)
    && files.some(file => file.startsWith('docs/stable/') || file === SIDEBAR)
    && !files.some(file => file.startsWith('docs/next/') || file === '.vitepress/_sidebar.ts'))

export const pin = (text, version) =>
  text.replace(/(ghcr\.io\/kloudkit\/workspace:v)\d+\.\d+\.\d+/g, `$1${version}`)

const commitsSince = source =>
  git('log', '--no-merges', '--name-only', '--format=%x00%h %s', `${source}..HEAD`)
    .split('\0')
    .filter(Boolean)
    .map(entry => {
      const [title, ...files] = entry.trim().split('\n')

      return { title, files: files.filter(Boolean) }
    })

const download = async (tag, path) => {
  const response = await fetch(`${RAW}/${tag}/${path}`)

  if (!response.ok) {
    throw new Error(`${tag}/${path}: HTTP ${response.status}`)
  }

  return response.text()
}

const markdown = dir =>
  fs.readdirSync(dir, { recursive: true })
    .filter(name => name.endsWith('.md'))
    .map(name => join(dir, name))

export const unusedPartials = (names, pages) =>
  names.filter(name => !pages.some(text => text.includes(`partials/${name}`)))

const freeze = name => {
  const docs = resolve(ROOT, 'docs', name)
  const data = resolve(ROOT, DATA, name)
  const partials = resolve(ROOT, 'docs/stable/partials')
  const frozen = join(docs, 'partials')

  execFileSync('node', ['scripts/generate-all.mjs'], {
    cwd: ROOT,
    env: { ...process.env, DOCS_VERSION: 'stable' },
  })

  const generated = fs.readFileSync(join(partials, '.gitignore'), 'utf8').split('\n').filter(Boolean)

  for (const file of generated) {
    fs.copyFileSync(join(partials, file), join(frozen, file))
  }

  const pages = markdown(docs).map(file => fs.readFileSync(file, 'utf8'))

  for (const file of ['.gitignore', ...unusedPartials(generated, pages)]) {
    fs.rmSync(join(frozen, file))
  }

  for (const file of fs.readdirSync(data).filter(file => !['env.json', 'sidebar.ts'].includes(file))) {
    fs.rmSync(join(data, file))
  }
}

const copyTracked = (from, to) => {
  for (const file of git('ls-files', '-z', from).split('\0').filter(Boolean)) {
    fs.cpSync(resolve(ROOT, file), resolve(ROOT, to, file.slice(from.length + 1)))
  }
}

const archiveStable = previous => {
  const name = `v${previous}`

  if (fs.existsSync(resolve(ROOT, 'docs', name))) {
    throw new Error(`docs/${name} already exists`)
  }

  copyTracked('docs/stable', `docs/${name}`)
  copyTracked(`${DATA}/stable`, `${DATA}/${name}`)
  freeze(name)
}

const replacePages = () => {
  fs.rmSync(resolve(ROOT, 'docs/stable'), { recursive: true })
  copyTracked('docs/next', 'docs/stable')
  fs.copyFileSync(resolve(ROOT, '.vitepress/_sidebar.ts'), resolve(ROOT, SIDEBAR))
}

const release = async options => {
  const { version } = options
  const tag = `v${version}`
  const state = JSON.parse(fs.readFileSync(resolve(ROOT, RELEASE), 'utf8'))

  const dirty = git('status', '--porcelain', '--untracked-files=no', '--', 'docs', '.vitepress').trimEnd()

  if (dirty) {
    throw new Error(`commit or drop these changes first:\n${dirty}`)
  }

  const lost = options['data-only'] ? [] : stableOnly(commitsSince(state.source))

  if (lost.length && !options['drop-stable-fixes']) {
    throw new Error([
      'these commits changed only stable, and copying docs/next/ would undo them:',
      ...lost.map(({ title }) => `  ${title}`),
      'port them to docs/next/, then pass --drop-stable-fixes',
    ].join('\n'))
  }

  const files = await Promise.all(
    dataFiles(load(await download(tag, 'shared/distribution.yaml')))
      .map(async ({ source, name }) => ({ name, text: await download(tag, source) })))
  const commands = files.find(({ name }) => name === COMMANDS)
  const nextCommands = fs.readFileSync(resolve(ROOT, DATA, COMMANDS), 'utf8')

  if (!commands) {
    throw new Error(`${tag} has no ${COMMANDS}`)
  }

  if (commands.text !== nextCommands && !options.commands) {
    throw new Error([
      `${COMMANDS} differs between ws-meta ${tag} and .vitepress/data.`,
      'ws-cli syncs separately, so the tag can miss its last change.',
      `Pass --commands next if docs/next/ holds only what ${tag} ships, or --commands tag to keep the tag's file.`,
    ].join('\n'))
  }

  if (options.commands === 'next') {
    commands.text = nextCommands
  }

  if (version !== state.version) {
    archiveStable(state.version)
  }

  if (!options['data-only']) {
    replacePages()
  }

  for (const { name, text } of files) {
    fs.writeFileSync(resolve(ROOT, DATA, 'stable', name), text)
  }

  for (const file of markdown(resolve(ROOT, 'docs/stable'))) {
    const text = fs.readFileSync(file, 'utf8')
    const pinned = pin(text, version)

    if (pinned !== text) {
      fs.writeFileSync(file, pinned)
    }
  }

  const source = options['data-only'] ? state.source : git('rev-parse', 'HEAD').trim()

  fs.writeFileSync(resolve(ROOT, RELEASE), `${JSON.stringify({ version, source }, null, 2)}\n`)
  console.log(`✔ stable is ${tag}; run pnpm build, then commit docs/ and ${DATA}/`)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    await release(parse(process.argv.slice(2)))
  } catch (error) {
    console.error(`✘ ${error.message}`)
    process.exit(1)
  }
}
