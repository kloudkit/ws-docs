import { readData, writePartial } from './lib.mjs'

const sortKey = name => name.toLowerCase().replace(/[^a-z0-9]/g, '')

export const render = fonts => [
  '| Name | License |',
  '| --- | --- |',
  ...Object.values(fonts)
    .sort((a, b) => sortKey(a.name).localeCompare(sortKey(b.name)))
    .map(meta => `| **[${meta.name}](${meta.home})** | ${meta.license ?? ''} |`),
].join('\n')

export const generate = () => {
  writePartial('fonts.md', render(readData('fonts.yaml').fonts))
}
