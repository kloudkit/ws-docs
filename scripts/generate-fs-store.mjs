import { byName, hasData, readData, writePartial } from './lib.mjs'

const DATA = 'fs-store.yaml'
const PLACEHOLDER = '*Pending first sync from `ws-feature-store` CI.*\n'

const lines = kept => (kept?.length ? kept.map(line => `\`${line}\``).join(', ') : 'newest')

const table = (heading, column, rows) => [
  `## ${heading}`,
  '',
  `| Name | ${column} |`,
  '| --- | :---: |',
  ...rows.sort(([a], [b]) => byName(a, b)).map(([name, value]) => `| \`${name}\` | ${value} |`),
  '',
]

export const render = store =>
  [
    ...table('Upstream Packages', 'Versions', Object.entries(store['conda-forge'] ?? {}).map(([name, kept]) => [name, lines(kept)])),
    ...table('KloudKIT Packages', 'Version', Object.entries(store.kloudkit ?? {}).map(([name, { version }]) => [name, version])),
  ].join('\n')

export const generate = () => {
  if (!hasData(DATA)) {
    writePartial('fs-store.md', PLACEHOLDER, 'placeholder, data file missing')
    return
  }

  writePartial('fs-store.md', render(readData(DATA)))
}
