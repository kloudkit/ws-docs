import { readData, writePartial } from './lib.mjs'

const badge = version => {
  const match = String(version ?? '').match(/^(\d+)\.(\d+)/)

  return match ? `<Badge type="info" text="${match[1]}.${match[2]}" />` : ''
}

export const render = dependencies => {
  const entries = Object.entries(dependencies).filter(([, meta]) => meta.group)
  const groups = Object.groupBy(entries, ([, meta]) => meta.group)
  const sections = []
  const links = []

  for (const group of Object.keys(groups).sort()) {
    sections.push(
      `## ${group}`,
      '',
      '| Name | Version | License |',
      '| --- | :---: | --- |',
    )

    for (const [name, meta] of groups[group].sort(([a], [b]) => a.localeCompare(b))) {
      sections.push(`| **[${name}][]** | ${badge(meta.version)} | ${meta.license ?? ''} |`)
      links.push(`[${name}]: ${meta.home}`)
    }

    sections.push('')
  }

  return [...sections, ...links.sort()].join('\n')
}

export const generate = () => {
  writePartial('dependencies.md', render(readData('dependencies.yaml').dependencies))
}
