import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import { basename, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { load } from 'js-yaml'
import { ARCHIVE } from './version.mjs'

const ROOT = resolve(import.meta.dirname, '..')
const RAW = 'https://raw.githubusercontent.com/kloudkit/ws-meta'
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
        .filter(({ repo, path }) => repo === 'ws-docs' && path.startsWith('.vitepress/data/'))
        .map(({ path }) => ({ source, name: basename(path) })))

export const stableOnly = commits =>
  commits.filter(({ files }) =>
    !files.includes('stable/release.json')
    && files.some(file => file.startsWith('stable/docs/') || file === 'stable/sidebar.ts')
    && !files.some(file => file.startsWith('docs/') || file === '.vitepress/_sidebar.ts'))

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

const freeze = target => {
  const partials = resolve(ROOT, 'stable/docs/partials')
  const frozen = join(target, 'docs/partials')

  execFileSync('node', ['scripts/generate-all.mjs'], {
    cwd: ROOT,
    env: { ...process.env, DOCS_VERSION: 'stable' },
  })

  const generated = fs.readFileSync(join(partials, '.gitignore'), 'utf8').split('\n').filter(Boolean)

  for (const name of generated) {
    fs.copyFileSync(join(partials, name), join(frozen, name))
  }

  const pages = markdown(join(target, 'docs')).map(file => fs.readFileSync(file, 'utf8'))

  for (const name of ['.gitignore', ...unusedPartials(generated, pages)]) {
    fs.rmSync(join(frozen, name))
  }

  for (const name of fs.readdirSync(join(target, 'data')).filter(name => name !== 'env.json')) {
    fs.rmSync(join(target, 'data', name))
  }
}

const archiveStable = previous => {
  const target = resolve(ROOT, ARCHIVE, `v${previous}`)

  if (fs.existsSync(target)) {
    throw new Error(`${ARCHIVE}/v${previous} already exists`)
  }

  for (const file of git('ls-files', '-z', 'stable').split('\0').filter(Boolean)) {
    if (file !== 'stable/release.json') {
      fs.cpSync(resolve(ROOT, file), resolve(target, relative('stable', file)))
    }
  }

  freeze(target)
}

const replacePages = () => {
  fs.rmSync(resolve(ROOT, 'stable/docs'), { recursive: true })

  for (const file of git('ls-files', '-z', 'docs', ':(exclude)docs/public').split('\0').filter(Boolean)) {
    fs.cpSync(resolve(ROOT, file), resolve(ROOT, 'stable', file))
  }

  fs.copyFileSync(resolve(ROOT, '.vitepress/_sidebar.ts'), resolve(ROOT, 'stable/sidebar.ts'))
}

const release = async options => {
  const { version } = options
  const tag = `v${version}`
  const state = JSON.parse(fs.readFileSync(resolve(ROOT, 'stable/release.json'), 'utf8'))

  const dirty = git('status', '--porcelain', '--untracked-files=no', '--', 'docs', 'stable', '.vitepress').trimEnd()

  if (dirty) {
    throw new Error(`commit or drop these changes first:\n${dirty}`)
  }

  const lost = options['data-only'] ? [] : stableOnly(commitsSince(state.source))

  if (lost.length && !options['drop-stable-fixes']) {
    throw new Error([
      'these commits changed only stable, and copying docs/ would undo them:',
      ...lost.map(({ title }) => `  ${title}`),
      'port them to docs/, then pass --drop-stable-fixes',
    ].join('\n'))
  }

  const files = await Promise.all(
    dataFiles(load(await download(tag, 'shared/distribution.yaml')))
      .map(async ({ source, name }) => ({ name, text: await download(tag, source) })))
  const commands = files.find(({ name }) => name === COMMANDS)
  const nextCommands = fs.readFileSync(resolve(ROOT, '.vitepress/data', COMMANDS), 'utf8')

  if (!commands) {
    throw new Error(`${tag} has no ${COMMANDS}`)
  }

  if (commands.text !== nextCommands && !options.commands) {
    throw new Error([
      `${COMMANDS} differs between ws-meta ${tag} and .vitepress/data.`,
      'ws-cli syncs separately, so the tag can miss its last change.',
      `Pass --commands next if docs/ holds only what ${tag} ships, or --commands tag to keep the tag's file.`,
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
    fs.writeFileSync(resolve(ROOT, 'stable/data', name), text)
  }

  for (const file of markdown(resolve(ROOT, 'stable/docs'))) {
    const text = fs.readFileSync(file, 'utf8')
    const pinned = pin(text, version)

    if (pinned !== text) {
      fs.writeFileSync(file, pinned)
    }
  }

  const source = options['data-only'] ? state.source : git('rev-parse', 'HEAD').trim()

  fs.writeFileSync(resolve(ROOT, 'stable/release.json'), `${JSON.stringify({ version, source }, null, 2)}\n`)
  console.log(`✔ stable is ${tag}; run pnpm build, then commit stable/ and ${ARCHIVE}/`)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    await release(parse(process.argv.slice(2)))
  } catch (error) {
    console.error(`✘ ${error.message}`)
    process.exit(1)
  }
}
