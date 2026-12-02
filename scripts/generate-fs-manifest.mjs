import { byName, hasData, readData, writePartial } from './lib.mjs'

const DATA = 'fs-manifest.json'
const PLACEHOLDER = '*Pending first sync from `ws-feature-store` CI.*\n'

const GROUPS = [
  ['apt', 'APT Packages'],
  ['artifact', 'Artifacts'],
]

const architectures = list => {
  const unique = [...new Set(list.filter(Boolean))].sort()

  return unique.length ? unique.map(a => (a === 'all' ? '`*`' : `\`${a}\``)).join(', ') : '-'
}

const group = (heading, entries) => {
  const packages = Object.values(Object.groupBy(entries, ({ name, version }) => `${name}\0${version ?? ''}`))
    .sort(([a], [b]) => byName(a.name, b.name))
    .map(builds => {
      const [{ name, version }] = builds

      return `| \`${name}\` | ${version ?? '-'} | ${architectures(builds.map(build => build.architecture))} |`
    })

  return [`## ${heading}`, '', '| Name | Version | Architecture |', '| --- | :---: | :---: |', ...packages, '']
}

export const render = manifest => {
  const sections = [`*Built: ${manifest.built}*`, '']

  for (const [type, heading] of GROUPS) {
    const entries = manifest.packages.filter(entry => entry.type === type)

    if (entries.length) {
      sections.push(...group(heading, entries))
    }
  }

  return sections.join('\n')
}

export const generate = () => {
  if (!hasData(DATA)) {
    writePartial('fs-manifest.md', PLACEHOLDER, 'placeholder, data file missing')
    return
  }

  writePartial('fs-manifest.md', render(readData(DATA)))
}
