import { byName, readData, writePartial } from './lib.mjs'

export const render = extensions => {
  const sorted = Object.entries(extensions).sort(([a], [b]) => byName(a, b))

  return [
    '| Name | License |',
    '| --- | --- |',
    ...sorted.map(([id, meta]) => `| **[${id}][]** | ${meta.license ?? ''} |`),
    '',
    ...sorted.map(([id, meta]) => `[${id}]: ${meta.home}`),
  ].join('\n')
}

export const generate = () => {
  writePartial('extensions.md', render(readData('extensions.yaml').extensions))
}
